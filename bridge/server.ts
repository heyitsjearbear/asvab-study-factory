import { createServer } from 'node:http'
import type { IncomingMessage } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import type { Auth } from './auth.ts'
import { catalog, infer } from './inference.ts'
import { safeCode } from '../src/provider.ts'
import type { Model, Status } from '../src/provider.ts'

const types: Record<string, string> = {
  '.html': 'text/html', '.svg': 'image/svg+xml', '.css': 'text/css',
  '.js': 'text/javascript', '.woff2': 'font/woff2',
}
const random = () => randomBytes(32).toString('hex')

async function read(req: IncomingMessage) {
  let body = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    body += chunk
    if (body.length > 12000) throw Error('invalid')
  }
  return body
}

export function bridge(auth: Auth, origin: string, launch: string) {
  const prefix = '/factory/' + random() + '/'
  const cookie = 'factory=' + random()
  let notice: string | undefined
  let owner = '', confirmed = false, limited = false
  let models: Model[] = []
  let running: AbortController | undefined
  function reset() {
    running?.abort()
    notice = undefined
    owner = ''
    models = []
    limited = confirmed = false
  }
  async function status(): Promise<Status> {
    const info = await auth.status()
    if (owner && !info.accounts.some(a => a.id === owner && a.id === info.active && a.plan && a.signedIn)) reset()
    return { ...info, notice: info.notice ?? notice, models, confirmed, limited }
  }

  return createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:")
    const reject = () => res.writeHead(403).end()
    const redirect = (location: string) => res.writeHead(303, { Location: location }).end()
    if (req.headers.host !== new URL(origin).host || !req.url?.startsWith('/') || req.url.startsWith('//')) return reject()
    const url = new URL(req.url, origin)
    const path = url.pathname
    const get = req.method === 'GET'
    const post = req.method === 'POST'
    const form = req.headers['content-type'] === 'application/x-www-form-urlencoded'
    try {
      if (post && path === '/pair' && form && launch && (await read(req)) === 'pair=' + launch) {
        launch = ''
        res.setHeader('Set-Cookie', cookie + '; HttpOnly; SameSite=Strict; Path=' + prefix)
        return redirect('/')
      }
      if (get && path === '/auth/callback') {
        try { await auth.finish(url.searchParams); reset() } catch { /* status includes a safe notice */ }
        return redirect('/return')
      }
      if (get && path === '/return') {
        return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(
          '<title>Study Factory</title><p>Return to ASVAB Study Factory and check your connection. You can close this tab.</p>')
      }
      if (get && (/^\/assets\/[\w.-]+$/.test(path) || path === '/factory.svg' || path === '/')) {
        const file = path === '/' ? '/index.html' : path
        const mime = types[extname(file)]
        if (!mime) return reject()
        if (path === '/') res.setHeader('Referrer-Policy', 'same-origin')
        const bytes = await readFile(new URL('../dist' + file, import.meta.url))
        res.writeHead(200, { 'Content-Type': mime })
        return res.end(path === '/' ? bytes.toString().replace('</head>',
          '<meta name="factory-bridge" content="' + prefix + '"></head>') : bytes)
      }
      if (!post || !path.startsWith(prefix) || req.headers.origin !== origin ||
          !req.headers.cookie?.split('; ').includes(cookie) ||
          (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return reject()
      const action = path.slice(prefix.length)
      if (action === 'connect' && form) {
        const fields = new URLSearchParams(await read(req))
        if (fields.get('consent') !== 'yes') return reject()
        if ((await auth.status()).pending) throw Error('busy')
        const destination = await auth.begin(fields.get('id') || undefined)
        if (new URL(destination).origin !== 'https://auth.openai.com') return reject()
        return redirect(destination)
      }
      if (req.headers['content-type'] !== 'application/json' || req.headers['x-factory'] !== '1') return reject()
      const { id, model, input, checked } = JSON.parse(await read(req))
      res.setHeader('Content-Type', 'application/json')
      if (action === 'cancel') await auth.cancel()
      else if (action === 'select' || action === 'disconnect') {
        if (typeof id !== 'string') return reject()
        reset()
        await auth[action](id)
      } else if (action === 'models' || action === 'confirm' || action === 'ask') {
        if (typeof id !== 'string' || !id || (await status()).active !== id) throw Error('auth')
        if (running) throw Error('busy')
        if (action === 'models') {
          const fetched = await catalog(await auth.token(id))
          if ((await status()).active !== id) throw Error('auth')
          notice = undefined
          owner = id
          models = fetched
        } else {
          if (id !== owner) throw Error('auth')
          if (action === 'confirm' && checked === true) {
            confirmed = true
            limited = false
          } else if (action === 'ask') {
            if (limited) throw Error('limit')
            if (!confirmed) throw Error('confirm')
            if (!models.some(m => m.slug === model)) throw Error('model')
            const controller = running = new AbortController()
            res.on('close', () => controller.abort())
            res.setHeader('Content-Type', 'application/x-ndjson')
            const line = (data: unknown) => res.write(JSON.stringify(data) + '\n')
            try {
              const token = await auth.token(id)
              const result = await infer(token, model, input,
                AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
                chunks => { if (chunks === 1 || chunks % 8 === 0) line({ chunks }) })
              if (!controller.signal.aborted) line(result)
            } catch (e) {
              const error = safeCode(e)
              if (error === 'limit') { limited = true; confirmed = false }
              if (['auth', 'expired', 'disabled', 'restricted', 'model'].includes(error)) {
                reset()
                notice = error
              }
              line({ error })
            } finally { running = undefined }
            return res.end()
          } else return reject()
        }
      } else if (action !== 'status') return reject()
      return res.end(JSON.stringify(await status()))
    } catch (e) {
      if (res.headersSent) return res.end()
      if (form) {
        notice = safeCode(e)
        return redirect('/return')
      }
      res.writeHead(400, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: safeCode(e) }))
    }
  })
}
