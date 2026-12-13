import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Auth } from '../bridge/auth.ts'

// All endpoints, identity, tokens and keyring state are synthetic. Use real signatures and encrypted temp files.
let home: string
let key: string | undefined
vi.mock('node:os', async original => ({
  ...await original<typeof import('node:os')>(), homedir: () => home,
}))
vi.mock('@napi-rs/keyring', () => ({
  AsyncEntry: class {
    async getPassword() { return key }
    async setPassword(value: string) { key = value }
  },
}))

const issuer = 'https://auth.openai.com'
const callback = 'http://127.0.0.1:5174/auth/callback'
const { privateKey, publicKey } = await generateKeyPair('RS256')
const jwk = await exportJWK(publicKey)
const posts: URLSearchParams[] = []
let auth: Auth, result: Response, revokeStatus: number

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'factory-auth-'))
  key = undefined
  auth = new Auth(callback)
  posts.length = 0
  revokeStatus = 200
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    expect(init.redirect).not.toBe('follow')
    if (url === issuer + '/.well-known/jwks.json') return Response.json({ keys: [jwk] })
    posts.push(init.body as URLSearchParams)
    if (url === issuer + '/api/accounts/oauth/revoke') return new Response(null, { status: revokeStatus })
    expect(url).toBe(issuer + '/api/accounts/oauth/token')
    return result.clone()
  }))
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await rm(home, { recursive: true })
})

const tokens = {
  token_type: 'Bearer', access_token: 'synthetic-access', refresh_token: 'synthetic-refresh',
  expires_in: 3600, scope: 'openid offline_access resource.invoke chatgpt.tokens.use.direct',
}
async function attempt(id?: string, overrides = {}, claims = {}, client = 'synthetic-client') {
  const url = new URL(await auth.begin(id))
  const params = url.searchParams
  const id_token = await new SignJWT({
    iss: issuer, aud: client, sub: 'simulated', nonce: params.get('nonce'),
    email: 'synthetic@example.invalid', exp: Math.floor(Date.now()/1000) + 300, ...claims,
  }).setProtectedHeader({ alg: 'RS256' }).sign(privateKey)
  result = Response.json({ ...tokens, id_token, ...overrides })
  const reply = new URLSearchParams({ state: params.get('state')!, code: 'synthetic-code', client_id: client })
  return { params, reply }
}

test('register with PKCE, resume securely, revoke, then reuse the host and issued client', async () => {
  expect((await auth.status()).accounts).toEqual([])
  expect(key).toBeUndefined()
  const { params, reply } = await attempt()
  expect(params.get('client_id')).toBe('dynamic_agent_client')
  expect(params.get('agent_name_hint')).toBe('ASVAB Study Factory')
  expect(params.get('ext_agent_host_id')).toMatch(/^urn:uuid:/)
  await auth.finish(reply)
  await expect(auth.finish(reply)).rejects.toThrow('invalid')
  expect(posts).toHaveLength(1)
  expect(posts[0].get('client_id')).toBe('synthetic-client')
  expect(posts[0].get('redirect_uri')).toBe(callback)
  expect(createHash('sha256').update(posts[0].get('code_verifier')!).digest('base64url'))
    .toBe(params.get('code_challenge'))
  const path = join(home, '.asvab-study-factory', 'oauth.enc')
  expect((await stat(path)).mode & 0o777).toBe(0o600)
  expect((await readFile(path)).includes('synthetic')).toBe(false)
  auth = new Auth(callback)
  const status = await auth.status()
  expect(JSON.stringify(status)).not.toContain('synthetic')
  const id = status.active!
  expect(await auth.token(id)).toBe(tokens.access_token)
  await auth.disconnect(id)
  expect(posts.at(-1)!.get('token')).toBe(tokens.refresh_token)
  await expect(auth.token(id)).rejects.toThrow('auth')
  const next = new URL(await auth.begin(id)).searchParams
  expect(next.get('client_id')).toBe('synthetic-client')
  expect(next.get('ext_agent_host_id')).toBe(params.get('ext_agent_host_id'))
  expect(next.has('id_token_hint')).toBe(false)
  expect(next.has('agent_name_hint')).toBe(false)
  await writeFile(path, 'corrupt')
  await expect(new Auth(callback).status()).rejects.toThrow('vault')
})

test('decline, cancellation, wrong state and missing registration cannot redeem a code', async () => {
  const { reply } = await attempt()
  await expect(auth.finish(new URLSearchParams({state:'other'}))).rejects.toThrow('invalid')
  reply.set('error', 'access_denied')
  await expect(auth.finish(reply)).rejects.toThrow('denied')
  expect((await auth.status()).notice).toBe('denied')
  const cancelled = await attempt()
  await auth.cancel()
  await expect(auth.finish(cancelled.reply)).rejects.toThrow('invalid')
  const missing = await attempt()
  missing.reply.delete('client_id')
  await expect(auth.finish(missing.reply)).rejects.toThrow('invalid')
  expect(posts).toHaveLength(0)
})

test.each([{ nonce: 'wrong' }, { aud: 'other' }, { iss: 'wrong' }, { exp: 1 }])(
  'reject invalid signed identity %o', async claims => {
    await expect(auth.finish((await attempt(undefined, {}, claims)).reply)).rejects.toThrow('invalid')
    expect((await auth.status()).accounts).toEqual([])
  },
)

test('identity alone is insufficient, and reauthorization cannot swap the client or subject', async () => {
  const { reply } = await attempt(undefined, { scope: 'openid' })
  reply.set('scope', tokens.scope)
  await auth.finish(reply)
  const id = (await auth.status()).active!
  await expect(auth.token(id)).rejects.toThrow('disabled')
  const retry = await attempt(id)
  expect(retry.params.get('prompt')).toBe('consent')
  retry.reply.set('client_id', 'other')
  await expect(auth.finish(retry.reply)).rejects.toThrow('invalid')
  await expect(auth.finish((await attempt(id, {}, {sub:'other'})).reply)).rejects.toThrow('invalid')
  await expect(auth.token(id)).rejects.toThrow('disabled')
})

test('refresh only once, preserve the rotating replacement and clear on terminal failure', async () => {
  await auth.finish((await attempt(undefined, { expires_in: 10 })).reply)
  const id = (await auth.status()).active!
  result = Response.json({ ...tokens, access_token: 'new', refresh_token: 'rotated' })
  expect(await Promise.all([auth.token(id), auth.token(id)])).toEqual(['new','new'])
  expect(posts).toHaveLength(2)
  expect(posts[1].has('scope')).toBe(false)
  expect(posts[1].get('refresh_token')).toBe(tokens.refresh_token)
  auth = new Auth(callback)
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3600_000)
  try {
    result = new Response(null, {status: 503})
    await expect(auth.token(id)).rejects.toThrow('unavailable')
    result = Response.json({ error: 'invalid_grant' }, {status: 400})
    await expect(auth.token(id)).rejects.toThrow('expired')
    expect(posts.at(-1)!.get('refresh_token')).toBe('rotated')
    await expect(auth.token(id)).rejects.toThrow('auth')
  } finally { vi.restoreAllMocks() }
})

test('isolate registrations and still sign out locally when remote revocation is unconfirmed', async () => {
  await auth.finish((await attempt()).reply)
  const first = (await auth.status()).active!
  await auth.finish((await attempt(undefined, {access_token:'other'}, {}, 'second')).reply)
  const second = (await auth.status()).active!
  await expect(auth.token(first)).rejects.toThrow('auth')
  await auth.select(first)
  expect(await auth.token(first)).toBe(tokens.access_token)
  revokeStatus = 400
  await expect(auth.disconnect(first)).rejects.toThrow('revocation')
  auth = new Auth(callback)
  await expect(auth.select(first)).rejects.toThrow('auth')
  await auth.select(second)
  expect(await auth.token(second)).toBe('other')
})

test('cancel during exchange discards and revokes the newly issued session', async () => {
  const { reply } = await attempt()
  vi.mocked(fetch).mockImplementationOnce(async () => {
    await auth.cancel()
    return result
  })
  await expect(auth.finish(reply)).rejects.toThrow('invalid')
  expect((await auth.status()).accounts).toEqual([])
  expect(posts.at(-1)!.get('token_type_hint')).toBe('refresh_token')
})
