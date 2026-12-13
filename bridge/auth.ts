import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { Vault } from './vault.ts'

// Endpoints pinned to OpenAI's published OIDC discovery metadata.
const issuer = 'https://auth.openai.com'
const jwks = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'))
const resource = 'https://api.openai.com/v1'
const direct = 'chatgpt.tokens.use.direct'
const dynamic = 'dynamic_agent_client'
const random = () => randomBytes(32).toString('base64url')
const ended = new Set(['invalid_grant', 'invalid_refresh_token', 'token_expired',
  'refresh_token_expired', 'refresh_token_invalidated', 'refresh_token_reused'])

interface Credentials {
  access: string
  refresh?: string
  identity: string
  expires: number
  scopes: string[]
}
interface Account {
  id: string
  label: string
  client: string
  subject?: string
  credentials?: Credentials
}
interface Store { host: string; active?: string; accounts: Account[] }
interface Pending { state: string; nonce: string; verifier: string; expires: number; account?: Account }

function plan(account: Account) {
  const scopes = account.credentials?.scopes ?? []
  return scopes.includes(direct) && scopes.includes('resource.invoke')
}

async function post(operation: 'token' | 'revoke', fields: Record<string, string>) {
  return fetch(issuer + '/api/accounts/oauth/' + operation, {
    method: 'POST', body: new URLSearchParams(fields), redirect: 'error', signal: AbortSignal.timeout(8000),
  }).catch(() => { throw Error('unavailable') })
}

async function exchange(account: Account, fields: Record<string, string>, nonce?: string) {
  const response = await post('token', { ...fields, client_id: account.client, resource })
  const body = await response.json().catch(() => null)
  if (response.status !== 200 || !body) {
    if (ended.has(body?.error)) throw Error('expired')
    throw Error(body?.error === 'invalid_client' ? 'invalid' : 'unavailable')
  }
  const refreshing = fields.grant_type === 'refresh_token'
  const scopes = typeof body.scope === 'string' ? body.scope.split(/\s+/)
    : refreshing ? account.credentials?.scopes : undefined
  if (!scopes || !/^Bearer$/i.test(body.token_type) || typeof body.access_token !== 'string' ||
      !body.access_token || !Number.isSafeInteger(body.expires_in) || body.expires_in <= 0 ||
      ((refreshing || scopes.includes('offline_access')) && !body.refresh_token) ||
      (body.refresh_token != null && typeof body.refresh_token !== 'string')) throw Error('invalid')

  if (!refreshing || body.id_token != null) {
    const { payload } = await jwtVerify(body.id_token, jwks, {
      issuer, audience: account.client, algorithms: ['RS256'], requiredClaims: ['exp', 'sub'],
    }).catch(() => { throw Error('invalid') })
    if (!payload.sub || typeof payload.sub !== 'string' || (nonce && payload.nonce !== nonce) ||
        (account.subject && payload.sub !== account.subject) ||
        ((payload.azp || Array.isArray(payload.aud) && payload.aud.length > 1) && payload.azp !== account.client))
      throw Error('invalid')
    account.subject = payload.sub
    if (typeof payload.email === 'string' && /^[a-z0-9]/i.test(payload.email))
      account.label = payload.email[0] + '••• · ' + account.id.slice(0, 6)
  }
  account.credentials = {
    access: body.access_token, refresh: body.refresh_token, identity: body.id_token ?? account.credentials?.identity,
    expires: Date.now() + body.expires_in * 1000, scopes,
  }
}

async function revoke(client: string, token: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await post('revoke', { client_id: client, token, token_type_hint: 'refresh_token' })
      .catch(() => undefined)
    if (response && response.status < 500) return response.status === 200
    if (!attempt) await wait(400)
  }
  return false
}

export class Auth {
  private readonly callback: string
  private readonly vault = new Vault<Store>()
  private cache?: Store
  private pending?: Pending
  private notice?: string
  private queue = Promise.resolve()

  constructor(callback: string) {
    if (!/^http:\/\/127\.0\.0\.1:\d+\/auth\/callback$/.test(callback)) throw Error('invalid')
    this.callback = callback
  }

  // A single loopback listener owns the vault. Serialize even concurrent tab requests
  // so a rotating refresh token can only be redeemed once.
  private run<T>(operation: (store: Store) => Promise<T>) {
    const job = this.queue.then(async () => {
      this.cache ??= await this.vault.read() ?? { host: '', accounts: [] }
      if (this.pending && this.pending.expires <= Date.now()) {
        this.pending = undefined
        this.notice = 'expired'
      }
      return operation(this.cache)
    })
    this.queue = job.then(() => {}, () => {})
    return job
  }

  private async save(store: Store, initialize = false) {
    await this.vault.write(store, initialize)
    this.cache = store
  }

  status() {
    return this.run(async ({ accounts, active }) => ({
      accounts: accounts.map(a => ({ id: a.id, label: a.label, plan: plan(a), signedIn: !!a.credentials })),
      active, pending: !!this.pending, notice: this.notice,
    }))
  }

  begin(id?: string) {
    return this.run(async store => {
      const account = store.accounts.find(a => a.id === id)
      if (id !== undefined && !account) throw Error('invalid')
      if (!store.host) {
        store = { ...store, host: 'urn:uuid:' + randomUUID() }
        await this.save(store, true)
      }
      const state = random(), nonce = random(), verifier = random()
      this.pending = { account, state, nonce, verifier, expires: Date.now() + 10 * 60_000 }
      this.notice = undefined
      const params = new URLSearchParams({
        client_id: account?.client ?? dynamic, ext_agent_host_id: store.host,
        response_type: 'code', redirect_uri: this.callback, resource, state, nonce,
        scope: 'openid profile email offline_access resource.invoke ' + direct,
        code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      })
      if (!account) params.set('agent_name_hint', 'ASVAB Study Factory')
      if (account?.credentials) {
        params.set('id_token_hint', account.credentials.identity)
        if (!plan(account)) params.set('prompt', 'consent')
      }
      return issuer + '/api/accounts/authorize?' + params
    })
  }

  finish(params: URLSearchParams) {
    return this.run(async store => {
      const flow = this.pending
      if (!flow || params.getAll('state').length !== 1 || flow.state !== params.get('state')) throw Error('invalid')
      try {
        if (['error', 'code', 'client_id'].some(k => params.getAll(k).length > 1)) throw Error('invalid')
        if (params.has('error')) throw Error(params.get('error') === 'access_denied' ? 'denied' : 'invalid')
        const code = params.get('code')
        const client = params.get('client_id') ?? flow.account?.client
        if (!code || !client || client === dynamic || (flow.account && flow.account.client !== client))
          throw Error('invalid')
        const saved = store.accounts.find(a => a.client === client)
        const id = saved?.id ?? randomUUID()
        const account: Account = saved ? { ...saved } : { client, id, label: 'Account ' + id.slice(0, 6) }
        const accounts = saved ? store.accounts.map(a => a === saved ? account : a) : [...store.accounts, account]
        try {
          await exchange(account, {
            grant_type: 'authorization_code', code, code_verifier: flow.verifier, redirect_uri: this.callback,
          }, flow.nonce)
        } catch (error) {
          // Retain only the issued registration for a fresh OAuth attempt after a stale code.
          if (this.pending === flow && !saved && error instanceof Error && error.message === 'expired')
            await this.save({ ...store, accounts })
          throw error
        }
        if (this.pending !== flow) {
          if (account.credentials?.refresh) await revoke(client, account.credentials.refresh)
          throw Error('invalid')
        }
        await this.save({ ...store, accounts, active: id })
      } catch (error) {
        if (this.pending !== flow) throw Error('invalid')
        this.notice = error instanceof Error && ['expired','denied','unavailable','vault'].includes(error.message)
          ? error.message : 'invalid'
        throw Error(this.notice)
      } finally {
        this.pending = undefined
      }
    })
  }

  cancel() {
    this.pending = undefined
    this.notice = undefined
    return Promise.resolve()
  }

  select(id: string) {
    return this.run(async store => {
      if (!store.accounts.find(a => a.id === id)?.credentials) throw Error('auth')
      await this.cancel()
      await this.save({ ...store, active: id })
    })
  }

  disconnect(id: string) {
    return this.run(async store => {
      await this.cancel()
      const account = store.accounts.find(a => a.id === id)
      if (!account) throw Error('invalid')
      const token = account.credentials?.refresh
      const confirmed = token ? await revoke(account.client, token) : !account.credentials
      delete account.credentials
      if (store.active === id) delete store.active
      await this.save(store)
      if (!confirmed) throw Error('revocation')
    })
  }

  token(id: string) {
    return this.run(async store => {
      const account = store.accounts.find(a => a.id === id && id === store.active)
      if (!account?.credentials) throw Error('auth')
      if (!plan(account)) throw Error('disabled')
      if (account.credentials.expires <= Date.now() + 60_000) {
        const token = account.credentials.refresh
        try {
          if (!token) throw Error('expired')
          await exchange(account, { grant_type: 'refresh_token', refresh_token: token })
        } catch (error) {
          if (error instanceof Error && error.message === 'expired') {
            delete account.credentials
            await this.save(store)
          }
          throw error
        }
        await this.save(store)
        if (!plan(account)) throw Error('disabled')
      }
      return account.credentials.access
    })
  }
}
