import type { StudyEvent } from '../domain/types'

const channels = ['master', 'music', 'ambience', 'characters', 'effects'] as const
export type Channel = (typeof channels)[number]

export const styles = [
  'Cozy lo-fi',
  'Ambient electronic',
  'Relaxing piano',
  'Cozy game',
  'Deep focus',
  'Upbeat',
  'No music',
] as const
export const trackCount = 4

export type AudioPrefs = {
  volumes: Record<Channel, number>
  enabled: Record<Channel, boolean>
  style: (typeof styles)[number]
  playing: boolean
  shuffle: boolean
  preset: string
  track: number
}

type AmbientCue = 'purr' | 'step' | 'meow' | 'typing' | 'mouse'
type Voice = 'soft' | 'keys' | 'pad' | 'pulse'
type Track = {
  beat: number
  voice: Voice
  roots: readonly number[]
  melody: readonly number[]
  octave: number
  accompaniment: number
}
type PitchedCue = readonly [start: number, end: number, duration: number, type?: OscillatorType]

const arrangements: Record<Exclude<AudioPrefs['style'], 'No music'>, Track> = {
  'Cozy lo-fi': { beat: 0.57, voice: 'soft', roots: [0, -3, 5, 7], melody: [0, 2, -1, 1, 2, 0, -1, 1], octave: 0, accompaniment: 0.8 },
  'Ambient electronic': { beat: 0.76, voice: 'pad', roots: [0, 3, -2, 5], melody: [2, -1, -1, 0, -1, 1, -1, -1], octave: 0, accompaniment: 0.42 },
  'Relaxing piano': { beat: 0.67, voice: 'keys', roots: [0, 7, -3, 5], melody: [0, -1, 1, 2, 3, 2, 1, -1], octave: 12, accompaniment: 0.46 },
  'Cozy game': { beat: 0.48, voice: 'soft', roots: [0, 5, 2, 7], melody: [2, 1, 0, 1, 2, -1, 3, 1], octave: 12, accompaniment: 0.73 },
  'Deep focus': { beat: 0.89, voice: 'pad', roots: [0, 0, -2, -2], melody: [0, -1, -1, -1, 2, -1, -1, -1], octave: 0, accompaniment: 0.18 },
  'Upbeat': { beat: 0.39, voice: 'pulse', roots: [0, -3, 5, 7], melody: [0, 2, 1, 3, 1, 2, 3, 2], octave: 12, accompaniment: 0.85 },
}

const toneCues = {
  correct: [[523, 523, 0.12], [659, 659, 0.15]],
  repair: [[349, 392, 0.14], [494, 494, 0.17]],
  verification: [[440, 440, 0.1], [523, 523, 0.12], [659, 659, 0.18]],
  recall: [[494, 494, 0.1], [659, 659, 0.14], [784, 784, 0.22]],
  miss: [[277, 220, 0.19]],
  lesson: [[392, 392, 0.13], [494, 494, 0.18]],
  station: [[294, 392, 0.15]],
  progress: [[392, 392, 0.11], [523, 523, 0.2]],
  complete: [[440, 440, 0.13], [554, 659, 0.24]],
  mastery: [[523, 523, 0.14], [659, 659, 0.18], [784, 880, 0.36]],
  purr: [[45, 41, 0.64, 'triangle']],
  step: [[112, 68, 0.085, 'triangle']],
  meow: [[615, 388, 0.38, 'triangle']],
  typing: [[246, 121, 0.049, 'triangle']],
  mouse: [[469, 219, 0.055, 'triangle']],
} as const satisfies Record<string, readonly PitchedCue[]>

const sampleRate = 20_000
const tau = Math.PI * 2

function note(data: Float32Array, from: number, duration: number, pitch: number, volume: number, voice: Voice) {
  const start = Math.floor(from * sampleRate)
  const length = Math.min(data.length - start, Math.floor(duration * sampleRate))
  const angle = (tau * 440 * 2 ** ((pitch - 69) / 12)) / sampleRate
  const attack = (voice === 'pad' ? 0.23 : 0.024) * sampleRate
  const release = (voice === 'pad' ? 0.35 : 0.14) * sampleRate
  const overtone = voice === 'keys' ? 0.26 : voice === 'pulse' ? 0.19 : 0.08
  for (let i = 0; i < length; i++) {
    const phase = angle * i
    const envelope = Math.min(1, i / attack, (length - i) / release)
    const decay = voice === 'keys' ? 1 / (1 + (i * 5) / sampleRate) : 1
    data[start + i] += volume * envelope * decay * (Math.sin(phase) + overtone * Math.sin(phase * 2.001))
  }
}

function makePhrase(context: AudioContext, track: Track, variant: number) {
  const beat = track.beat
  const buffer = context.createBuffer(1, Math.floor((beat * 16 + 0.06) * sampleRate), sampleRate)
  const data = buffer.getChannelData(0)
  const transpose = [0, 2, -2, 5][variant]
  for (let bar = 0; bar < 4; bar++) {
    const start = 0.03 + bar * beat * 4
    const root = 49 + transpose + track.roots[(bar + variant) % 4]
    const color = (bar + variant) % 3 === 1 ? 3 : 4
    const chord = [0, color, 7, 12]
    note(data, start, beat * 3.8, root - 12, 0.027 * track.accompaniment, 'pad')
    for (let index = 0; index < 3; index++) {
      const offset = track.voice === 'keys' ? index * beat * 0.45 : 0
      note(data, start + offset, beat * 2.5, root + chord[index], 0.016 * track.accompaniment, track.voice)
    }
    for (let step = 0; step < 8; step++) {
      const degree = track.melody[(step + variant * 2 + (bar % 2)) % 8]
      if (degree < 0) continue
      const emphasis = step % 2 === 0 ? 1 : 0.66
      note(
        data,
        start + step * beat * 0.5,
        beat * (track.voice === 'pad' ? 1.65 : 0.72),
        root + track.octave + chord[degree],
        emphasis * 0.044,
        track.voice,
      )
    }
  }
  const fadeLength = Math.floor(sampleRate * 0.045)
  for (let i = 1; i <= fadeLength; i++) data[data.length - i] *= i / fadeLength
  return buffer
}

function roomSound(preset: string) {
  if (preset === 'Rainy Night') return 'rain'
  if (preset === 'Living Bedroom') return 'night'
  if (preset === 'Deep Focus') return 'quiet'
  return 'fan'
}

function makeRoom(context: AudioContext, sound: ReturnType<typeof roomSound>) {
  const buffer = context.createBuffer(1, sampleRate * 6, sampleRate)
  const data = buffer.getChannelData(0)
  let seed = 4149
  let smooth = 0
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const white = seed / 2147483648 - 1
    smooth = smooth * 0.964 + white * 0.036
    const t = i / sampleRate
    const edge = Math.min(1, i / 480, (data.length - i) / 480)
    if (sound === 'rain') {
      const spray = 0.9 + Math.sin(tau * (t / 6)) * 0.1
      data[i] = edge * spray * (0.044 * white + 0.1 * smooth)
    } else if (sound === 'night') {
      const breeze = 0.62 + 0.38 * Math.sin(tau * (t / 3))
      const chirp = Math.max(0, Math.sin(tau * (t / 1.5))) ** 18
      data[i] = edge * (0.07 * smooth * breeze + 0.008 * chirp * Math.sin(tau * 240 * t))
    } else {
      const hum = Math.sin(tau * 49 * t) * (0.9 + 0.1 * Math.sin(tau * 2 * t))
      data[i] = edge * (0.086 * smooth + 0.008 * hum) * (sound === 'quiet' ? 0.56 : 1)
    }
  }
  return buffer
}

function eventCue(event: StudyEvent): keyof typeof toneCues | undefined {
  if (event.type === 'retention.failed') return 'miss'
  if (event.type.endsWith('.graded')) {
    const detail = event.detail as { correct?: unknown } | undefined
    if (detail?.correct === false) return 'miss'
    if (detail?.correct === true) {
      if (event.type === 'repair.graded') return 'repair'
      if (event.type === 'retest.graded') return 'verification'
      if (event.type === 'retention.graded') return 'recall'
      return 'correct'
    }
  }
  switch (event.type) {
    case 'mastery.approved':
      return 'mastery'
    case 'session.completed':
      return 'complete'
    case 'review.opened':
    case 'grade.corrected':
      return 'progress'
    case 'diagnosis.recorded':
    case 'repair.started':
      return 'lesson'
    case 'session.started':
    case 'session.resumed':
    case 'verification.started':
    case 'retention.confirmation':
    case 'diagnosis.requested':
      return 'station'
  }
}

type Playback = { source: AudioBufferSourceNode; envelope: GainNode }
type Music = {
  style: Exclude<AudioPrefs['style'], 'No music'>
  selected: number
  variant: number
  shuffle: boolean
  buffer?: AudioBuffer
  voice?: Playback
  offset: number
  started: number
}

function normalizedTrack(track: number) {
  return Number.isFinite(track) ? ((Math.trunc(track) % trackCount) + trackCount) % trackCount : 0
}

function startPlayback(
  audio: AudioContext,
  output: GainNode,
  buffer: AudioBuffer,
  loop: boolean,
  offset = 0,
): Playback {
  const source = audio.createBufferSource()
  const envelope = audio.createGain()
  source.buffer = buffer
  source.loop = loop
  envelope.gain.setValueAtTime(0, audio.currentTime)
  envelope.gain.setTargetAtTime(1, audio.currentTime, 0.06)
  source.connect(envelope)
  envelope.connect(output)
  source.start(0, offset)
  return { source, envelope }
}

function stopPlayback(audio: AudioContext, playback?: Playback) {
  if (!playback) return
  const now = audio.currentTime
  playback.source.onended = () => {
    playback.source.disconnect()
    playback.envelope.disconnect()
  }
  playback.envelope.gain.setTargetAtTime(0, now, 0.045)
  playback.source.stop(now + 0.21)
}

export class Soundscape {
  private audio?: AudioContext
  private gains?: Record<Channel, GainNode>
  private prefs?: AudioPrefs
  private room?: { sound: ReturnType<typeof roomSound>; voice: Playback }
  private music?: Music
  private events = new Set<string>()
  private cueTime = new Map<AmbientCue, number>()
  private pendingEffect?: { cue: keyof typeof toneCues; expires: number }

  unlock(prefs: AudioPrefs): void {
    try {
      if (!this.audio || this.audio.state === 'closed') {
        if (typeof globalThis.AudioContext !== 'function') return
        const audio = new AudioContext()
        this.audio = audio
        const gains = {
          master: audio.createGain(),
          music: audio.createGain(),
          ambience: audio.createGain(),
          characters: audio.createGain(),
          effects: audio.createGain(),
        }
        for (const channel of channels) {
          gains[channel].gain.value = 0
          gains[channel].connect(channel === 'master' ? audio.destination : gains.master)
        }
        this.gains = gains
        this.prefs = undefined
      }
      const audio = this.audio
      if (audio.state !== 'running') {
        void audio.resume().then(() => {
          if (this.audio !== audio) return
          const effect = this.pendingEffect
          this.pendingEffect = undefined
          if (effect && performance.now() < effect.expires) this.playCue('effects', effect.cue)
        }).catch(() => {})
      }
      this.update(prefs)
    } catch {
      this.close()
    }
  }

  update(prefs: AudioPrefs): void {
    const previous = this.prefs
    this.prefs = prefs
    const audio = this.audio
    const gains = this.gains
    if (!audio || !gains || audio.state === 'closed') return
    try {
      for (const channel of channels) {
        const volume = prefs.volumes[channel]
        if (previous?.volumes[channel] === volume && previous.enabled[channel] === prefs.enabled[channel]) continue
        const level = prefs.enabled[channel] && Number.isFinite(volume) ? Math.min(100, Math.max(0, volume)) / 100 : 0
        const parameter = gains[channel].gain
        const now = audio.currentTime
        parameter.cancelAndHoldAtTime(now)
        if (level === 0) parameter.linearRampToValueAtTime(0, now + 0.016)
        else parameter.setTargetAtTime(level, now, 0.07)
      }
      const sound = roomSound(prefs.preset)
      const ambienceOn = prefs.enabled.master && prefs.enabled.ambience
      if (this.room && (!ambienceOn || this.room.sound !== sound)) {
        stopPlayback(audio, this.room.voice)
        this.room = undefined
      }
      if (ambienceOn && !this.room) {
        this.room = { sound, voice: startPlayback(audio, gains.ambience, makeRoom(audio, sound), true) }
      }
      this.updateMusic(audio, gains.music, prefs)
    } catch {
      // Optional audio must never interrupt study or saving progress.
    }
  }

  private updateMusic(audio: AudioContext, output: GainNode, prefs: AudioPrefs) {
    const { style, shuffle } = prefs
    const selected = normalizedTrack(prefs.track)
    let music = this.music
    if (style === 'No music') {
      stopPlayback(audio, music?.voice)
      this.music = undefined
      return
    }
    if (!music || style !== music.style || selected !== music.selected || shuffle !== music.shuffle) {
      stopPlayback(audio, music?.voice)
      this.music = music = { style, shuffle, selected, variant: selected, offset: 0, started: 0 }
    }
    const playing = prefs.playing && prefs.enabled.master && prefs.enabled.music
    if (!playing && music.voice && music.buffer) {
      music.offset = (music.offset + audio.currentTime - music.started) % music.buffer.duration
      stopPlayback(audio, music.voice)
      music.voice = undefined
    }
    if (playing && !music.voice) this.playMusic(audio, output, music)
  }

  private playMusic(audio: AudioContext, output: GainNode, music: Music) {
    music.buffer ??= makePhrase(audio, arrangements[music.style], music.variant)
    const playback = startPlayback(audio, output, music.buffer, !music.shuffle, music.offset)
    music.voice = playback
    music.started = audio.currentTime
    playback.source.onended = () => {
      playback.source.disconnect()
      playback.envelope.disconnect()
      if (this.music !== music || music.voice !== playback || !music.shuffle) return
      music.voice = undefined
      music.buffer = undefined
      music.offset = 0
      music.variant = (music.variant + 1 + Math.floor(Math.random() * (trackCount - 1))) % trackCount
      try {
        this.playMusic(audio, output, music)
      } catch {
        // A closed or interrupted audio context can reject playback.
      }
    }
  }

  event(event: StudyEvent): void {
    const cue = eventCue(event)
    if (!cue || !event.id || this.events.has(event.id)) return
    this.events.add(event.id)
    if (this.events.size > 128) this.events.delete(this.events.values().next().value!)
    if (this.audio?.state === 'suspended' && this.prefs?.enabled.master && this.prefs.enabled.effects) {
      // Lock In can save before the browser finishes enabling audio on its first click.
      this.pendingEffect = { cue, expires: performance.now() + 800 }
    } else {
      this.playCue('effects', cue)
    }
  }

  ambient(cue: AmbientCue): void {
    const audio = this.audio
    if (!audio || audio.state !== 'running' || !this.prefs?.enabled.characters) return
    const now = audio.currentTime
    const minimum = cue === 'purr' || cue === 'meow' ? 1.4 : cue === 'step' ? 0.18 : 0.1
    if (now - (this.cueTime.get(cue) ?? -Infinity) < minimum) return
    this.cueTime.set(cue, now)
    this.playCue('characters', cue)
  }

  private playCue(channel: 'characters' | 'effects', cue: keyof typeof toneCues) {
    const audio = this.audio
    const output = this.gains?.[channel]
    if (!audio || !output || audio.state !== 'running' || !this.prefs?.enabled.master || !this.prefs.enabled[channel]) return
    try {
      const tones: readonly PitchedCue[] = toneCues[cue]
      const level = channel === 'effects' ? 0.07 : 0.047
      tones.forEach(([from, to, duration, type = 'sine'], index) => {
        const at = audio.currentTime + index * 0.086
        const oscillator = audio.createOscillator()
        const envelope = audio.createGain()
        oscillator.type = type
        oscillator.frequency.setValueAtTime(from, at)
        oscillator.frequency.exponentialRampToValueAtTime(to, at + duration)
        envelope.gain.setValueAtTime(0.0001, at)
        envelope.gain.exponentialRampToValueAtTime(level, at + 0.025)
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration)
        oscillator.connect(envelope)
        envelope.connect(output)
        oscillator.onended = () => {
          oscillator.disconnect()
          envelope.disconnect()
        }
        oscillator.start(at)
        oscillator.stop(at + duration)
      })
    } catch {
      // Playback is optional.
    }
  }

  close(): void {
    const audio = this.audio
    this.audio = undefined
    this.gains = undefined
    this.music = undefined
    this.room = undefined
    this.prefs = undefined
    this.pendingEffect = undefined
    this.events.clear()
    this.cueTime.clear()
    if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
  }
}
