import { useEffect, useRef, useState } from 'react'
import { MessagesSquare } from 'lucide-react'
import type { State } from '../domain/types'
import { tutorInput } from '../domain/tutor'
import { messages, safeCode } from '../provider'
import type { Completion } from '../provider'
import { base, provider } from './connection'
import type { Connection } from './connection'
import './tutor.css'

function Usage() {
  return <a target="_blank" rel="noreferrer" href="https://chatgpt.com/settings/usage">Manage usage ↗</a>
}

export function ConnectionPanel({ connection: c }: { connection: Connection }) {
  const { active, status, busy, update } = c
  const [id, pick] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [checked, check] = useState(false)
  useEffect(() => {
    if (!status.pending && (c.welcome || status.notice)) setWaiting(false)
  }, [status.pending, c.welcome, status.notice])
  if (!base) return <p>{messages.local}</p>
  if (c.welcome) return <div className="tutor">
    <h3>ChatGPT plan connected</h3>
    <p>Each tutor question uses your shared allowance. You can set a limit in ChatGPT settings.</p>
    <Usage />
    <button className="primary" onClick={() => c.greet(false)}>Got it</button>
  </div>
  return <div className="tutor">
    <div className="row between"><strong>{active?.signedIn ? active.label : 'Disconnected'}</strong><Usage /></div>
    <p>{status.notice === 'auth' || status.notice === 'expired' ? 'Sign-in required' : active?.plan ? 'Plan authorized' : active?.signedIn ? 'Signed in · plan permission missing' : 'Local synthetic study'}
      {' · '}{status.confirmed ? 'Tutoring enabled' : 'Tutoring off'}</p>
    {c.error && <p role="alert">{c.error}</p>}
    {status.limited && <p role="alert">{messages.limit}</p>}
    {active?.plan && status.notice !== 'auth' && status.notice !== 'expired' && <>
      {status.models.length > 0 && <label>Using ChatGPT plan
        <select aria-label="Tutor model" value={c.model?.slug} onChange={e => c.choose(e.target.value)}>
          {status.models.map(m => <option key={m.slug} value={m.slug}>{m.name}</option>)}
        </select>
      </label>}
      <button disabled={busy} className="secondary" onClick={() => update('models', active.id)}>
        {status.models.length ? 'Refresh models' : 'Check available models'}
      </button>
      {status.models.length > 0 && !status.confirmed && <>
        <p>Plus shares usage with Work and Codex. Credit access and automatic purchases can cause charges.
          Under App limits, save a weekly limit below 100% for this app or disable app credit use.
          The Factory cannot check those settings.</p>
        <label className="row"><input type="checkbox" checked={checked} onChange={e => check(e.target.checked)} />
          I verified that this app cannot use credits{status.limited ? ' and the limit has reset' : ''}.</label>
        <button className="primary" disabled={!checked || busy} onClick={() => { check(false); void update('confirm', active.id) }}>
          Enable for this run
        </button>
      </>}
      {status.confirmed && <p>Ask for help after checking a practice answer. Independent checks stay hint-free.</p>}
    </>}
    {status.accounts.length > 0 && <div className="accounts">
      {status.accounts.map(a => <div key={a.id} className="row">
        <b>{a.label}</b>
        {a.signedIn && a.id !== active?.id && <button onClick={() => update('select', a.id)}>Switch</button>}
        <button onClick={() => pick(a.id)} disabled={id === a.id}>Reconnect</button>
        {a.signedIn && <button className="danger" onClick={() => update('disconnect', a.id)}>Disconnect</button>}
      </div>)}
    </div>}
    {waiting || status.pending ? <>
      <p>Finish in the OpenAI tab. If you closed it, cancel sign-in here.</p>
      <button className="secondary" onClick={() => { setWaiting(false); void update() }}>Check connection</button>
      <button className="plain" onClick={() => { setWaiting(false); void update('cancel') }}>Cancel sign-in</button>
    </> : <details open={!!id || !status.accounts.length}>
      <summary>{id ? 'Reconnect ' + status.accounts.find(a => a.id === id)?.label : 'Connect ChatGPT'}</summary>
      <p>For your personal account on this computer. OpenAI verifies identity and asks separately about plan use.
        The local bridge encrypts your account details and tokens with a key in your system keychain.
        Disconnect removes local tokens and requests revocation. A registration and masked label remain for reconnection.</p>
      <p>Only when you ask, OpenAI receives one synthetic item, its solution, your answer,
        relevant diagnosis, optional note and last tutor reply. Keep notes synthetic. No chats or learning database are shared.
        Your credit settings apply. <a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noreferrer">OpenAI privacy</a></p>
      <form action={base + 'connect'} method="post" target="_blank" rel="noopener"
        onSubmit={() => window.setTimeout(() => setWaiting(true), 100)}>
        <input type="hidden" name="id" value={id} />
        <button className="signin" type="submit" name="consent" value="yes" disabled={busy || c.error === messages.local}>Continue with ChatGPT</button>
      </form>
      {id && <button className="plain" onClick={() => pick('')}>Use a different account</button>}
    </details>}
    {busy && <small role="status">Checking connection…</small>}
  </div>
}

export function Tutor({ state, connection: c, open }: { state: State; connection: Connection; open: () => void }) {
  const [note, write] = useState('')
  const [result, set] = useState<Completion>()
  const [progress, report] = useState<number>()
  const [error, show] = useState('')
  const controller = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => controller.current?.abort(), [])
  if (!base || !tutorInput(state, '')) return null
  if (!c.active?.plan || !c.model || !c.status.confirmed) return (
    <button className="text-button" onClick={open}><MessagesSquare />
      {c.status.limited ? 'Usage limit reached · Manage usage' : 'Local feedback · Set up ChatGPT'}
    </button>
  )
  async function ask() {
    const input = tutorInput(state, note.trim(), result?.reply)
    if (!c.active || !input || controller.current) return
    const request = controller.current = new AbortController()
    report(0)
    show('')
    try {
      const data = await provider.ask(c.active.id, c.model.slug, input, request.signal, report)
      if (!request.signal.aborted) { set(data); write('') }
    } catch (e) {
      const code = request.signal.aborted ? 'cancelled' : safeCode(e)
      show(messages[code])
      if (['auth','limit','model','disabled','expired','restricted','confirm'].includes(code)) {
        void c.update()
        open()
      }
    } finally {
      controller.current = undefined
      report(undefined)
    }
  }
  const reply = result?.reply
  return <section className="tutor" aria-label="ChatGPT tutor">
    <div className="row between"><button onClick={open}>{c.model.name} · Using ChatGPT plan</button><Usage /></div>
    {reply && result && <>
      <h3>ChatGPT suggestion · {reply.diagnosis}</h3>
      <p>{reply.explanation}</p><strong>{reply.followUp}</strong><small>Suggested next step · {reply.next}</small>
      <small>Completed · {result.stats.chunks} parts · first {result.stats.firstMs} ms · total {result.stats.ms} ms · {result.stats.bytes} bytes
        {result.stats.tokens !== undefined && ' · ' + result.stats.tokens + ' tokens'}</small>
    </>}
    <textarea aria-label="Reasoning or follow-up" placeholder="Optional · Share your method or ask a follow-up. Synthetic examples only."
      maxLength={400} value={note} onChange={e => write(e.target.value)} disabled={progress !== undefined} />
    {error && <p role="alert">{error}</p>}
    {progress !== undefined ? <div className="row between"><small role="status">
      {progress ? 'Checking streamed reply · ' + progress + ' parts' : 'Thinking…'}</small>
      <button onClick={() => controller.current?.abort()}>Cancel</button></div> :
      <button className="secondary" disabled={!!reply && !note.trim()} onClick={ask}>
        {error ? 'Try again' : reply ? 'Ask follow-up' : 'Ask ChatGPT'}
      </button>}
  </section>
}
