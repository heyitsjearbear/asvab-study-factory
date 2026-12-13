import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { X, ChevronRight, Check, RotateCcw, CalendarPlus } from 'lucide-react'
import { plan } from '../domain/planner'
import { activities, conceptIcon, relativeDate, subjects } from './labels'
import type { Mission, State } from '../domain/types'
import type { Command } from '../storage/sandbox'

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialogHeading"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="dialog-body">
        <div className="row between">
          <h2 id="dialogHeading">{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Missions({
  state,
  plans,
  pick,
}: {
  state: State
  plans: Mission[]
  pick: (m: Mission) => void
}) {
  return (
    <>
      <p>Choose a synthetic mission for your {state.minutes}-minute study window.</p>
      {plans.map((m, i) => {
        const concept = state.concepts.find((c) => c.id === m.conceptId)!
        const Icon = conceptIcon(state, concept)
        return (
          <button className="pick" key={concept.id} onClick={() => pick(m)}>
            <Icon className="gold" />
            <div>
              <strong>{concept.name}</strong>
              {i === 0 && <em>Recommended</em>}
              <small>
                {subjects[concept.subject]} · {activities[m.activity]}
              </small>
            </div>
            <ChevronRight />
          </button>
        )
      })}
      {!plans.length && <p>No fresh items left. Reset the demo to replay.</p>}
    </>
  )
}
export function Progress({ state }: { state: State }) {
  return (
    <>
      <p>Synthetic progress · {state.day}</p>
      {state.concepts.map((c) => {
        const attempts = state.attempts.filter((a) => a.conceptId === c.id)
        const gaps = state.weaknesses.filter((w) => w.conceptId === c.id && w.status !== 'resolved')
        return (
          <details key={c.id}>
            <summary>
              {c.name}
              <small>
                {c.mastery}
                {c.due ? ' · ' + relativeDate(state.day, c.due) : ''}
              </small>
            </summary>
            <p>
              {subjects[c.subject]} · {c.priority} priority
            </p>
            <p>
              {attempts.length} attempts · {attempts.filter((a) => a.independent).length} independent
            </p>
            {gaps.map((w) => (
              <p key={w.id}>
                {w.diagnosis} · {w.status}
              </p>
            ))}
            {c.needsRetest && <p>Awaiting verification</p>}
            {(!c.due || c.due <= state.day || c.needsRetest) &&
              !plan(state).some((m) => m.conceptId === c.id) && (
                <p>No complete fresh set remains. Reset the demo to replay.</p>
              )}
          </details>
        )
      })}
    </>
  )
}
type SettingsProps = {
  state: State
  send: (a: Command) => void
  shirt: string
  setShirt: (v: string) => void
  reduced: boolean
  setReduced: (v: boolean) => void
}
export function Settings({ state, send, shirt, setShirt, reduced, setReduced }: SettingsProps) {
  const [confirm, ask] = useState(false)
  return (
    <>
      <p>Synthetic demo · Saved in this browser only</p>
      <label className="row between pref">
        Reduce motion
        <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
      </label>
      <div className="row between pref">
        Avatar shirt
        <div className="row">
          {['#a28aff', '#ffb45c', '#59cbb5', '#f7ecd5'].map((color, i) => (
            <button
              className="swatch"
              key={color}
              aria-label={['Lavender', 'Orange', 'Teal', 'Cream'][i] + ' shirt'}
              aria-pressed={shirt === color}
              style={{ backgroundColor: color }}
              onClick={() => setShirt(color)}
            >
              {shirt === color && <Check />}
            </button>
          ))}
        </div>
      </div>
      <h3>Demo clock · {state.day}</h3>
      <p>Advance the synthetic calendar to try scheduled reviews. The clock stays fixed between visits.</p>
      <button
        className="secondary"
        disabled={!!state.session}
        onClick={() => send({ type: 'advance', days: 1 })}
      >
        <CalendarPlus />
        Advance one day
      </button>
      {state.session && <small>Finish the session and return home to advance.</small>}
      <h3>Reset sandbox</h3>
      {confirm ? (
        <>
          <p>Erase all demo attempts, reviews and settings? This cannot be undone.</p>
          <button className="secondary danger" onClick={() => send({ type: 'reset' })}>
            Yes, reset demo
          </button>
          <button className="plain" onClick={() => ask(false)}>
            Cancel
          </button>
        </>
      ) : (
        <button className="secondary" onClick={() => ask(true)}>
          <RotateCcw />
          Reset demo
        </button>
      )}
    </>
  )
}
