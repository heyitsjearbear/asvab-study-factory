import { useState } from 'react'
import {
  ArrowLeftRight,
  Clock3,
  Play,
  ChevronRight,
  MoonStar,
  Sun,
  Flame,
  RotateCw,
  Wrench,
  CalendarClock,
  ChartNoAxesColumn,
  Sparkles,
  ClipboardList,
} from 'lucide-react'
import type { Action, Energy, Mission as Plan, State } from '../domain/types'
import { activities, subjects, conceptIcon, queue } from './labels'

type Props = {
  state: State
  saving: boolean
  mission?: Plan
  send: (action: Action) => void
  choose: () => void
  progress: () => void
}
const energies = ['Tired', 'Normal', 'Energized'] as const
const times = [10, 20, 45, 60]
export function Mission({ state, saving, mission, send, choose, progress }: Props) {
  const { minutes, energy, session } = state
  const [custom, setCustom] = useState(!times.includes(minutes))
  const [draft, setDraft] = useState(String(minutes))
  const change = (minutes: number, energy: Energy) => send({ type: 'preferences', minutes, energy })
  const invalid = custom && !(Number.isInteger(+draft) && +draft >= 1 && +draft <= 180)
  const totals = queue(state)
  const concept = state.concepts.find((c) => c.id === mission?.conceptId)
  const Icon = concept ? conceptIcon(state, concept) : Sparkles
  const paused = !!session?.paused
  return (
    <aside className="dashboard">
      <section className="panel mission">
        <div className="row between">
          <h2>
            <ClipboardList className="gold" />
            {paused ? 'Saved session' : 'Today’s mission'}
          </h2>
          {!paused && mission && (
            <button className="text-button" onClick={choose}>
              <ArrowLeftRight size={15} />
              Change
            </button>
          )}
        </div>
        {mission && concept ? (
          <>
            <div className="topic">
              <span className="topic-icon">
                <Icon fill={concept.id === 'EI-MOCK-001' ? 'currentColor' : 'none'} />
              </span>
              <div>
                <h1>{concept.name}</h1>
                <p>{subjects[concept.subject]}</p>
              </div>
            </div>
            <div className="tags">
              <span>
                {activities[mission.activity]} · ~{mission.minutes} min
              </span>
              <span className="status">{concept.mastery}</span>
            </div>
            <p className="reason">
              <Sparkles size={17} />
              {paused ? 'Your answers are saved. Pick up where you left off.' : mission.reason}
            </p>
            {!paused && (
              <div className="options">
                <fieldset>
                  <legend>
                    <Clock3 />
                    Study time <span>min</span>
                  </legend>
                  <div className="choices time">
                    {times.map((t) => (
                      <button
                        key={t}
                        aria-label={t + ' minutes'}
                        aria-pressed={!custom && minutes === t}
                        onClick={() => {
                          setCustom(false)
                          change(t, energy)
                        }}
                      >
                        {t}
                      </button>
                    ))}
                    <button
                      aria-pressed={custom}
                      onClick={() => {
                        setDraft(String(minutes))
                        setCustom(true)
                      }}
                    >
                      Custom
                    </button>
                  </div>
                  {custom && (
                    <label className="custom">
                      Minutes (1–180)
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={draft}
                        onChange={(e) => {
                          const v = e.target.value
                          setDraft(v)
                          if (Number.isInteger(+v) && +v >= 1 && +v <= 180) change(+v, energy)
                        }}
                      />
                    </label>
                  )}
                </fieldset>
                <fieldset>
                  <legend>
                    <Flame />
                    Energy
                  </legend>
                  <div className="choices energy">
                    {energies.map((e, i) => {
                      const Glyph = [MoonStar, Sun, Flame][i]
                      return (
                        <button key={e} aria-pressed={energy === e} onClick={() => change(minutes, e)}>
                          <Glyph />
                          {e}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              </div>
            )}
            <button
              className="primary lock"
              disabled={!paused && (invalid || saving)}
              onClick={() => send(paused ? { type: 'resume' } : { type: 'start', mission })}
            >
              <Play size={23} fill="currentColor" />
              {paused ? 'Resume session' : 'Lock In'}
            </button>
          </>
        ) : (
          <p>
            No fresh set is available today. Advance the demo clock for scheduled reviews or reset the sandbox
            in Settings.
          </p>
        )}
      </section>
      <section className="panel queue">
        <button className="row between" onClick={progress}>
          <h2>
            <ChartNoAxesColumn className="gold" />
            Factory queue
          </h2>
          <ChevronRight />
        </button>
        <div className="numbers">
          <div>
            <b>
              <Wrench />
              {totals.repair}
            </b>
            In repair
          </div>
          <div>
            <b>
              <RotateCw />
              {totals.verify}
            </b>
            To retest
          </div>
          <div>
            <b>
              <CalendarClock />
              {totals.due}
            </b>
            Reviews due
          </div>
        </div>
      </section>
    </aside>
  )
}
