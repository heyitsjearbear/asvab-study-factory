import { afterEach, describe, expect, it, vi } from 'vitest'
import { Soundscape } from '../src/audio/sound'
import type { AudioPrefs } from '../src/audio/sound'
import type { StudyEvent } from '../src/domain/types'

const prefs: AudioPrefs = {
  volumes: { master: 70, ambience: 40, music: 35, characters: 55, effects: 60 },
  enabled: { master: true, ambience: true, music: true, characters: true, effects: true },
  style: 'Cozy lo-fi',
  playing: true,
  shuffle: false,
  preset: 'Cozy Study',
  track: 0,
}

const outcome: StudyEvent = {
  id: 'first-grade',
  type: 'practice.graded',
  day: '2099-01-10',
  stage: 'Attempt',
  detail: { correct: true },
}

function param() {
  return {
    value: 1,
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelAndHoldAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  }
}

class MockSource {
  readonly connect = vi.fn()
  readonly disconnect = vi.fn()
  readonly start = vi.fn()
  readonly stop = vi.fn()
  readonly frequency = param()
  loop = false
  buffer?: ReturnType<MockAudioContext['createBuffer']>
  onended: (() => void) | null = null
}

class MockAudioContext {
  static current?: MockAudioContext
  state = 'suspended'
  currentTime = 0
  destination = {}
  buffers: MockSource[] = []
  oscillators: MockSource[] = []
  gains: ReturnType<typeof param>[] = []
  resume = vi.fn(async () => { this.state = 'running' })
  close = vi.fn(async () => { this.state = 'closed' })
  constructor() {
    MockAudioContext.current = this
  }
  createGain() {
    const gain = param()
    this.gains.push(gain)
    return { gain, connect: vi.fn(), disconnect: vi.fn() }
  }
  createBuffer(_channels: number, samples: number, rate: number) {
    const data = new Float32Array(samples)
    return { duration: samples / rate, getChannelData: () => data }
  }
  createBufferSource() {
    const source = new MockSource()
    this.buffers.push(source)
    return source
  }
  createOscillator() {
    const source = new MockSource()
    this.oscillators.push(source)
    return source
  }
}

afterEach(() => {
  MockAudioContext.current = undefined
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('procedural soundscape', () => {
  it('initializes only on explicit unlock and closes the active context', () => {
    vi.stubGlobal('AudioContext', MockAudioContext)
    const sound = new Soundscape()
    sound.update(prefs)
    sound.event(outcome)
    sound.ambient('purr')
    expect(MockAudioContext.current).toBeUndefined()
    sound.unlock(prefs)
    const audio = MockAudioContext.current!
    expect(audio.resume).toHaveBeenCalledTimes(1)
    expect(audio.buffers).toHaveLength(2)
    expect(audio.gains[0].setTargetAtTime).toHaveBeenCalledWith(0.7, 0, 0.07)
    sound.unlock(prefs)
    expect(MockAudioContext.current).toBe(audio)
    expect(audio.buffers).toHaveLength(2)
    sound.close()
    expect(audio.close).toHaveBeenCalledTimes(1)
  })

  it.each([[150, 1], [2000, 0]])('handles the first Lock In cue after a %i ms audio resume', async (delay, expected) => {
    let release!: () => void
    const ready = new Promise<void>((resolve) => { release = resolve })
    class DelayedAudioContext extends MockAudioContext {
      override resume = vi.fn(async () => {
        await ready
        this.state = 'running'
      })
    }
    vi.stubGlobal('AudioContext', DelayedAudioContext)
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0)
    const sound = new Soundscape()
    sound.unlock(prefs)
    const audio = MockAudioContext.current!
    const started = { ...outcome, type: 'session.started' } satisfies StudyEvent
    sound.event(started)
    sound.event(started)
    expect(audio.oscillators).toHaveLength(0)

    clock.mockReturnValue(delay)
    release()
    await audio.resume.mock.results[0].value
    sound.event(started)
    expect(audio.oscillators).toHaveLength(expected)
    sound.close()
  })

  it('resumes paused music from the playhead and advances shuffle to a different loop', () => {
    vi.stubGlobal('AudioContext', MockAudioContext)
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const sound = new Soundscape()
    sound.unlock(prefs)
    const audio = MockAudioContext.current!
    audio.currentTime = 1.2
    sound.update({ ...prefs, playing: false })
    expect(audio.buffers[1].stop).toHaveBeenCalledTimes(1)
    sound.update(prefs)
    expect(audio.buffers[2].start).toHaveBeenCalledWith(0, 1.2)
    sound.update({ ...prefs, shuffle: true })
    const first = audio.buffers[3]
    expect(first.loop).toBe(false)
    first.onended?.()
    const second = audio.buffers[4]
    expect(second.buffer?.getChannelData().slice(1500, 1530)).not.toEqual(
      first.buffer?.getChannelData().slice(1500, 1530),
    )
    sound.close()
  })

  it('deduplicates saved event IDs and rate-limits scene cues', () => {
    vi.stubGlobal('AudioContext', MockAudioContext)
    const sound = new Soundscape()
    sound.unlock(prefs)
    const audio = MockAudioContext.current!
    sound.event(outcome)
    sound.event(outcome)
    expect(audio.oscillators).toHaveLength(2)
    sound.ambient('meow')
    sound.ambient('meow')
    expect(audio.oscillators).toHaveLength(3)
    audio.currentTime = 2
    sound.ambient('meow')
    expect(audio.oscillators).toHaveLength(4)
    sound.update({ ...prefs, enabled: { ...prefs.enabled, master: false } })
    sound.event({ ...outcome, id: 'muted-grade' })
    expect(audio.oscillators).toHaveLength(4)
    sound.close()
  })

  it('silences categories and master within 16 milliseconds and fades them back in', () => {
    vi.stubGlobal('AudioContext', MockAudioContext)
    const sound = new Soundscape()
    sound.unlock(prefs)
    const audio = MockAudioContext.current!
    const [master, music, ambience, characters, effects] = audio.gains
    audio.currentTime = 1
    sound.update({ ...prefs, enabled: { master: false, music: false, ambience: false, characters: false, effects: false } })
    for (const gain of [master, music, ambience, characters, effects]) {
      expect(gain.cancelAndHoldAtTime).toHaveBeenLastCalledWith(1)
      expect(gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, 1.016)
    }
    audio.currentTime = 2
    sound.update(prefs)
    expect(master.setTargetAtTime).toHaveBeenLastCalledWith(0.7, 2, 0.07)
    expect(music.setTargetAtTime).toHaveBeenLastCalledWith(0.35, 2, 0.07)
    sound.close()
  })

  it('tolerates unavailable browser audio', () => {
    vi.stubGlobal('AudioContext', undefined)
    const sound = new Soundscape()
    expect(() => sound.unlock(prefs)).not.toThrow()
    expect(() => sound.update(prefs)).not.toThrow()
    expect(() => sound.event(outcome)).not.toThrow()
    expect(() => sound.close()).not.toThrow()
  })
})
