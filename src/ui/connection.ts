import { useEffect, useState, useRef } from 'react'
import { validateReply } from '../domain/tutor'
import { safeCode, messages } from '../provider'
import type { Completion, Status, TutorProvider } from '../provider'

export const base = document.querySelector<HTMLMetaElement>('meta[name=factory-bridge]')?.content

async function send(action: string, data: unknown, signal?: AbortSignal) {
  if (!base) throw Error('local')
  const res = await fetch(base + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Factory': '1' },
    redirect: 'error', body: JSON.stringify(data), signal: signal ?? AbortSignal.timeout(25000),
  })
  if (res.status === 403) throw Error('local')
  return res
}

export const provider: TutorProvider = {
  async status(action = 'status', id) {
    const response = await send(action, { id, checked: action === 'confirm' })
    const result = await response.json()
    if (!response.ok || result.error) throw Error(result.error)
    return result
  },
  async ask(id, model, input, signal, progress) {
    const response = await send('ask', { id, model, input }, signal)
    if (!response.ok) throw Error((await response.json()).error)
    if (!response.body) throw Error('interrupted')
    const stream = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    try {
      while (true) {
        const { done, value } = await stream.read()
        if (done) throw Error('interrupted')
        buffer += value
        if (buffer.length > 32000) throw Error('invalid')
        const lines = buffer.split('\n')
        buffer = lines.pop()!
        for (const line of lines) {
          const part = JSON.parse(line)
          if (part.error) throw Error(part.error)
          if (Number.isSafeInteger(part.chunks)) progress(part.chunks)
          else if (part.stats?.model === model && part.stats.chunks > 0) {
            return { reply: validateReply(input, part.reply), stats: part.stats } as Completion
          } else throw Error('invalid')
        }
      }
    } finally { void stream.cancel().catch(() => {}) }
  },
}

export function useConnection() {
  const [status, set] = useState<Status>({ accounts: [], pending: false, models: [], confirmed: false, limited: false })
  const [error, show] = useState('')
  const [busy, wait] = useState(false)
  const [chosen, choose] = useState('')
  const [welcome, greet] = useState(false)
  const sequence = useRef(0)
  const current = useRef<string | undefined>(undefined)
  const active = status.accounts.find(a => a.id === status.active)
  const model = status.models.find(m => m.slug === chosen) ?? status.models.find(m => m.slug === 'gpt-6.1-sol') ?? status.models.find(m => /mini|nano/.test(m.slug)) ?? status.models[0]
  async function update(action = 'status', id?: string) {
    const serial = ++sequence.current
    wait(true)
    show('')
    try {
      const data = await provider.status(action, id)
      if (serial !== sequence.current) return
      set(data)
      if (data.active !== current.current) choose('')
      current.current = data.active
      if (data.notice) show(messages[safeCode(Error(data.notice))])
      if (data.accounts.some(a => a.id === data.active && a.plan)) {
        try {
          if (!localStorage.getItem('demo-welcomed')) {
            greet(true)
            localStorage.setItem('demo-welcomed', '1')
          }
        } catch { /* account controls still explain usage */ }
      }
    } catch (e) {
      const notice = messages[safeCode(e)]
      if (action !== 'status') await update()
      show(notice)
    } finally { if (serial === sequence.current) wait(false) }
  }
  useEffect(() => {
    if (base) void update()
    const check = () => { if (base) void update() }
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [])
  return { status, active, model, choose, update, busy, error, welcome, greet }
}
export type Connection = ReturnType<typeof useConnection>
