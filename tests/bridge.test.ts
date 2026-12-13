import { once } from 'node:events'
import { test, expect, vi } from 'vitest'
import { bridge } from '../bridge/server.ts'
import type { Auth } from '../bridge/auth.ts'

test('checks browser pairing, request origin, current account, catalog and cost confirmation before inference', async () => {
  const token = vi.fn(async () => 'fixture')
  const auth = {
    status: async () => ({ accounts: [{ id: 'demo', label: 'Demo', signedIn: true, plan: true }],
      pending: false, active: 'demo' }), token,
  }
  const origin = 'http://127.0.0.1:4185'
  const server = bridge(auth as unknown as Auth, origin, 'fixture')
  const local = globalThis.fetch
  server.listen(4185, '127.0.0.1')
  await once(server, 'listening')
  try {
    const page = await (await local(origin)).text()
    const prefix = page.match(/name="factory-bridge" content="([^"]+)"/)![1]
    const pair = () => local(origin + '/pair', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ pair: 'fixture' }), redirect: 'manual',
    })
    const session = await pair()
    expect(session.status).toBe(303)
    expect((await pair()).status).toBe(403)
    const cookie = session.headers.get('set-cookie')!
    expect(cookie).toContain('HttpOnly; SameSite=Strict; Path=' + prefix)
    const call = (action: string, fields = {}, headers = {}) => local(origin + prefix + action, {
      method: 'POST', body: JSON.stringify({ id: 'demo', ...fields }),
      headers: { cookie: cookie.split(';')[0], origin, 'Content-Type': 'application/json', 'X-Factory': '1', ...headers },
    })
    for (const headers of [{ cookie: '' }, { origin: 'https://example.invalid' }, { 'X-Factory': '' }])
      expect((await call('status', {}, headers)).status).toBe(403)
    expect((await call('arbitrary')).status).toBe(403)
    expect((await call('models', { id: 'other' })).status).toBe(400)
    expect(token).not.toHaveBeenCalled()
    const fake = vi.fn(async () => Response.json({ models: [{ visibility: 'list', slug: 'mock', display_name: 'Simulated' }] }))
    vi.stubGlobal('fetch', fake)
    expect((await call('models')).status).toBe(200)
    expect(await (await call('ask', { model: 'mock' })).json()).toEqual({ error: 'confirm' })
    expect((await call('confirm')).status).toBe(403)
    expect((await call('confirm', { checked: true })).status).toBe(200)
    expect(await (await call('ask', { model: 'unlisted' })).json()).toEqual({ error: 'model' })
    expect(fake).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
    server.close()
    server.closeAllConnections()
  }
})
