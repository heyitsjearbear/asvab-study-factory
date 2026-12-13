import { ConnectionPanel, Tutor } from './ui/Tutor'
import { base, useConnection } from './ui/connection'
import { createRoot } from 'react-dom/client'
import { useEffect, useState, useRef } from 'react'
import { Volume2, VolumeX, House, BookOpen, ChartNoAxesColumn, FlaskConical, Settings as Gear } from 'lucide-react'
import '@fontsource-variable/nunito-sans'
import './ui/styles.css'
import { access } from './storage/sandbox'
import type { Snapshot, Command } from './storage/sandbox'
import { plan } from './domain/planner'
import { Mission } from './ui/Mission'
import { RoomView } from './ui/RoomView'
import Study from './ui/Study'
import { Modal, Settings, Progress, Missions } from './ui/Dialogs'

import { Soundscape } from './audio/sound'
import { AudioControls, readAudio, saveAudio, defaultAudio } from './ui/Audio'

type Dialog = 'Connect ChatGPT' | 'Soundscape' | 'Choose mission' | 'Progress' | 'Settings'
type Preferences = Extract<Command, { type: 'preferences' }>
const defaultMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
function cosmetic(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}
function saveCosmetic(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Cosmetic preferences can stay in memory when browser storage is restricted.
  }
}
function App() {
  const connection = useConnection()
  const connect = () => show('Connect ChatGPT')
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [modal, show] = useState<Dialog>()
  useEffect(() => { if (connection.welcome) connect() }, [connection.welcome])
  const [override, setOverride] = useState<string>()
  const [shirt, setShirt] = useState(() => cosmetic('demo-shirt', '#a28aff'))
  const [reduced, setReduced] = useState(() => cosmetic('demo-motion', String(defaultMotion)) === 'true')
  const [pending, setPending] = useState<Preferences>()
  const queued = useRef<Preferences | undefined>(undefined)
  const [dashboardKey, refreshDashboard] = useState(0)
  const [sound] = useState(() => new Soundscape())
  const [audio, setAudio] = useState(readAudio)
  useEffect(() => () => sound.close(), [sound])
  useEffect(() => {
    sound.update(audio)
    saveAudio(audio)
  }, [sound, audio])
  const [error, setError] = useState('')
  const busy = useRef<Command['type'] | undefined>(undefined)
  useEffect(() => {
    access()
      .then((r) => setSnapshot(r.snapshot))
      .catch(() => setError('Browser storage unavailable. Enable IndexedDB and reload.'))
  }, [])
  useEffect(() => saveCosmetic('demo-shirt', shirt), [shirt])
  useEffect(() => saveCosmetic('demo-motion', String(reduced)), [reduced])
  if (!snapshot) return <p className="loading">{error || 'Opening your study space…'}</p>
  const { revision } = snapshot
  const state = pending
    ? { ...snapshot.state, minutes: pending.minutes, energy: pending.energy }
    : snapshot.state
  const { session } = state
  const studying = session && !session.paused
  const plans = plan(state)
  const mission = session?.mission ?? plans.find((m) => m.conceptId === override) ?? plans[0]
  async function send(command: Command) {
    // Coalesce rapid edits without queuing an answer or replaying a stale tab's actions.
    if (command.type === 'preferences') {
      if (busy.current && busy.current !== 'preferences') return
      setPending(command)
      setOverride(undefined)
      if (busy.current) {
        queued.current = command
        return
      }
    }
    if (busy.current) return
    busy.current = command.type
    try {
      let expected = revision
      let stale = false
      do {
        const result = await access({ command, expected, id: crypto.randomUUID() })
        setSnapshot(result.snapshot)
        stale = result.stale
        const event = result.snapshot.state.events.at(-1)
        if (!stale && event?.id === result.snapshot.revision && result.snapshot.revision !== expected) {
          sound.event(event)
        }
        if (stale || !queued.current) break
        expected = result.snapshot.revision
        command = queued.current
        queued.current = undefined
      } while (true)
      if (stale || command.type === 'reset') refreshDashboard((key) => key + 1)
      setError(stale ? 'Another tab saved first. Your session was refreshed. Please try again.' : '')
      if (command.type !== 'advance') show(undefined)
      if (['reset', 'home', 'advance', 'start', 'preferences'].includes(command.type)) setOverride(undefined)
      if (!stale && command.type === 'reset') {
        setAudio(defaultAudio)
        setReduced(defaultMotion)
        setShirt('#a28aff')
      }
      if (command.type !== 'preferences') window.scrollTo(0, 0)
    } catch {
      if (command.type === 'preferences') refreshDashboard((key) => key + 1)
      setError('Could not save. Your previous progress is intact. Retry this action.')
    } finally {
      queued.current = undefined
      setPending(undefined)
      busy.current = undefined
    }
  }
  const choose = () => show('Choose mission')
  const progress = () => show('Progress')
  return (
    <div className="app" data-reduced={reduced} onClickCapture={() => sound.unlock(audio)}>
      <header>
        <div className="brand">
          <img src="/factory.svg" alt="" />
          <span>
            ASVAB
            <br />
            Study Factory
          </span>
        </div>
        <nav>
          <button
            aria-current={!studying ? 'page' : undefined}
            onClick={() => (studying ? send({ type: 'home' }) : show(undefined))}
          >
            <House />
            Home
          </button>
          <button
            aria-current={studying ? 'page' : undefined}
            onClick={() => (session ? session.paused && send({ type: 'resume' }) : choose())}
          >
            <BookOpen />
            Study
          </button>
          <button onClick={progress}>
            <ChartNoAxesColumn />
            Progress
          </button>
        </nav>
        <div className="tools">
          {base ? <button className="connect" onClick={connect}>
            <FlaskConical /> Synthetic · {connection.status.limited ? 'Limit' :
              connection.status.confirmed ? 'ChatGPT on' : connection.active?.signedIn ? 'Connected' : 'Connect ChatGPT'}
          </button> : <span><FlaskConical /> Synthetic demo</span>}
          <button className="icon" aria-label="Soundscape" onClick={() => show('Soundscape')}>
            {audio.enabled.master && audio.volumes.master ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="icon" aria-label="Settings" onClick={() => show('Settings')}>
            <Gear />
          </button>
        </div>
      </header>
      {error && (
        <button role="alert" className="alert" onClick={() => setError('')}>
          {error}
        </button>
      )}
      <main className={studying ? 'active' : ''}>
        <RoomView ambient={(cue) => sound.ambient(cue)} {...{ state, shirt, reducedMotion: reduced }} />
        {studying ? (
          <Study key={session.id + session.phase + session.questionId} {...{ state, send }}>
            <Tutor key={JSON.stringify([connection.active?.id, connection.model?.slug, connection.status.confirmed])}
              state={state} connection={connection} open={connect} />
          </Study>
        ) : (
          <Mission key={dashboardKey} saving={!!pending} {...{ state, mission, send, choose, progress }} />
        )}
      </main>
      {modal && (
        <Modal title={modal} close={() => { connection.greet(false); show(undefined) }}>
          {modal === 'Connect ChatGPT' && <ConnectionPanel connection={connection} key={connection.active?.id} />}
          {modal === 'Choose mission' && (
            <Missions
              state={state}
              plans={plans}
              pick={(m) => {
                setOverride(m.conceptId)
                show(undefined)
              }}
            />
          )}
          {modal === 'Soundscape' && <AudioControls prefs={audio} change={setAudio} />}
          {modal === 'Progress' && <Progress state={state} />}
          {modal === 'Settings' && <Settings {...{ state, send, shirt, setShirt, reduced, setReduced }} />}
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
