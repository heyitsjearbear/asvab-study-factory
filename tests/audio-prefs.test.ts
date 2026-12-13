import { afterEach, expect, test, vi } from 'vitest'
import { defaultAudio, readAudio, saveAudio } from '../src/ui/Audio'
import type { AudioPrefs } from '../src/audio/sound'

function localPrefs() {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  })
  return values
}

afterEach(() => vi.unstubAllGlobals())

test('uses a quiet Cozy Study default and persists independent mixer settings', () => {
  const stored = localPrefs()
  expect(readAudio()).toEqual(defaultAudio)
  expect(defaultAudio).toMatchObject({ preset: 'Cozy Study', style: 'Cozy lo-fi' })
  expect(defaultAudio.volumes.master).toBeLessThan(50)
  const prefs: AudioPrefs = {
    volumes: { master: 60, music: 43, ambience: 14, characters: 29, effects: 31 },
    enabled: { master: false, music: true, ambience: false, characters: true, effects: false },
    style: 'Relaxing piano',
    playing: false,
    shuffle: true,
    preset: 'Rainy Night',
    track: 3,
  }
  saveAudio(prefs)
  expect(stored.size).toBe(1)
  expect(readAudio()).toEqual(prefs)
})

test('keeps valid stored values and replaces invalid mixer fields', () => {
  const stored = localPrefs()
  stored.set('demo-audio', JSON.stringify({
    volumes: { master: 110, music: 'loud', ambience: -30, characters: 31.6 },
    enabled: { music: false, ambience: 'off' },
    style: 'External stream',
    playing: 7,
    shuffle: true,
    preset: 'Saved unknown mix',
    track: 30,
  }))
  expect(readAudio()).toEqual({
    ...defaultAudio,
    volumes: { ...defaultAudio.volumes, master: 100, ambience: 0, characters: 32 },
    enabled: { ...defaultAudio.enabled, music: false },
    shuffle: true,
  })
})

test('handles malformed JSON and denied writes', () => {
  const stored = localPrefs()
  stored.set('demo-audio', '<invalid')
  expect(readAudio()).toEqual(defaultAudio)
  vi.stubGlobal('localStorage', {
    getItem() { throw new Error('read denied') },
    setItem() { throw new Error('write denied') },
  })
  expect(readAudio()).toEqual(defaultAudio)
  expect(() => saveAudio(defaultAudio)).not.toThrow()
})
