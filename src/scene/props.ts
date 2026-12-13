import type { Action, Stage } from '../domain/types'
export type AmbientCue = 'purr' | 'step' | 'meow' | 'typing' | 'mouse'
export interface RoomProps {
  ambient?: (cue: AmbientCue) => void
  stage: Stage
  eventId: string
  eventAction?: Action['type']
  mood: 'idle' | 'working' | 'waiting' | 'milestone' | 'resting'
  reducedMotion: boolean
  shirt: string
}
