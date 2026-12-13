import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Box, PencilLine, ScanSearch, Wrench, RefreshCw, Archive, ChevronRight, PawPrint } from 'lucide-react'
import { stages } from '../domain/types'
import type { State } from '../domain/types'
import type { RoomProps } from '../scene/props'

const Room = lazy(() => import('../scene/Room'))
const symbols = [Box, PencilLine, ScanSearch, Wrench, RefreshCw, Archive]
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="fallback">
        <PawPrint />
        3D unavailable. You can still study here.
      </div>
    ) : (
      this.props.children
    )
  }
}
export function RoomView({
  state,
  ambient,
  shirt,
  reducedMotion,
}: {
  ambient?: RoomProps['ambient']
  state: State
  shirt: string
  reducedMotion: boolean
}) {
  const session = state.session
  const event = state.events.at(-1)
  const eventId = event?.id ?? ''
  const lastEvent = useRef(eventId)
  const [celebrate, setCelebrate] = useState(false)
  useEffect(() => {
    if (lastEvent.current === eventId) return
    lastEvent.current = eventId
    if (event?.type !== 'mastery.approved') {
      setCelebrate(false)
      return
    }
    setCelebrate(true)
    const timer = window.setTimeout(() => setCelebrate(false), 2100)
    return () => clearTimeout(timer)
  }, [eventId, event?.type])
  const mood: RoomProps['mood'] = celebrate
    ? 'milestone'
    : session?.paused || session?.phase === 'summary'
      ? 'resting'
      : !session
        ? 'idle'
        : ['question', 'diagnosis', 'checkpoint'].includes(session.phase)
          ? 'waiting'
          : 'working'
  const stage = event?.stage ?? 'Source'
  return (
    <div className="workspace">
      <div
        className="room"
        role="img"
        aria-label={
          'A miniature study bedroom with an orange tabby and four kitten workers. Current station is ' +
          stage
        }
      >
        <SceneBoundary>
          <Suspense
            fallback={
              <div className="fallback">
                <PawPrint />
                Opening the workshop…
              </div>
            }
          >
            <Room eventAction={event?.action?.type} {...{ stage, eventId, mood, reducedMotion, shirt, ambient }} />
          </Suspense>
        </SceneBoundary>
        {celebrate && (
          <div className="milestone" role="status">
            <PawPrint size={20} />
            Mastery updated
          </div>
        )}
      </div>
      <ol className="line" aria-label="Learning stations">
        {stages.map((name, i) => {
          const Icon = symbols[i]
          return (
            <li key={name} aria-current={name === stage ? 'step' : undefined}>
              <span>
                <Icon />
              </span>
              {name}
              {i < 5 && <ChevronRight className="arrow" />}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
