import { Cat, CloudRain, Music2, Pause, Play, Shuffle, SkipForward, Volume2, VolumeX, Zap } from 'lucide-react'
import { styles, trackCount } from '../audio/sound'
import type { AudioPrefs, Channel } from '../audio/sound'
import './audio.css'

const storageKey = 'demo-audio'
const channels = ['master', 'music', 'ambience', 'characters', 'effects'] as const
const allEnabled: Record<Channel, boolean> = {
  master: true,
  music: true,
  ambience: true,
  characters: true,
  effects: true,
}

type Mix = Pick<AudioPrefs, 'volumes' | 'enabled' | 'style' | 'playing'>
const mixes = {
  'Cozy Study': {
    volumes: { master: 42, music: 32, ambience: 34, characters: 23, effects: 34 },
    enabled: allEnabled,
    style: 'Cozy lo-fi',
    playing: true,
  },
  'Deep Focus': {
    volumes: { master: 38, music: 29, ambience: 21, characters: 18, effects: 19 },
    enabled: { ...allEnabled, characters: false },
    style: 'Deep focus',
    playing: true,
  },
  'Lock In': {
    volumes: { master: 53, music: 43, ambience: 18, characters: 27, effects: 46 },
    enabled: allEnabled,
    style: 'Upbeat',
    playing: true,
  },
  'Rainy Night': {
    volumes: { master: 44, music: 23, ambience: 61, characters: 24, effects: 25 },
    enabled: allEnabled,
    style: 'Relaxing piano',
    playing: true,
  },
  'Living Bedroom': {
    volumes: { master: 47, music: 25, ambience: 55, characters: 57, effects: 39 },
    enabled: allEnabled,
    style: 'No music',
    playing: false,
  },
  Silent: {
    volumes: { master: 42, music: 32, ambience: 34, characters: 23, effects: 34 },
    enabled: { ...allEnabled, master: false },
    style: 'No music',
    playing: false,
  },
} satisfies Record<string, Mix>

type Preset = keyof typeof mixes | 'Custom'
const presets = [...(Object.keys(mixes) as (keyof typeof mixes)[]), 'Custom'] as const
const roomPresets = ['Rainy Night', 'Living Bedroom', 'Deep Focus']

export const defaultAudio: AudioPrefs = {
  ...mixes['Cozy Study'],
  preset: 'Cozy Study',
  shuffle: false,
  track: 0,
}

function fields(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

export function readAudio(): AudioPrefs {
  let saved: Record<string, unknown> = {}
  try {
    const value = localStorage.getItem(storageKey)
    if (value !== null) saved = fields(JSON.parse(value))
  } catch {
    // Audio still works for the current visit when preferences are unavailable.
  }

  const storedVolumes = fields(saved.volumes)
  const storedEnabled = fields(saved.enabled)
  const volumes = { ...defaultAudio.volumes }
  const enabled = { ...defaultAudio.enabled }
  for (const channel of channels) {
    const volume = storedVolumes[channel]
    const active = storedEnabled[channel]
    if (typeof volume === 'number' && Number.isFinite(volume)) {
      volumes[channel] = Math.round(Math.max(0, Math.min(100, volume)))
    }
    if (typeof active === 'boolean') enabled[channel] = active
  }

  const { style, preset, playing, shuffle, track } = saved
  return {
    volumes,
    enabled,
    style: styles.find((entry) => entry === style) ?? defaultAudio.style,
    preset: presets.find((entry) => entry === preset) ?? defaultAudio.preset,
    playing: typeof playing === 'boolean' ? playing : defaultAudio.playing,
    shuffle: typeof shuffle === 'boolean' ? shuffle : defaultAudio.shuffle,
    track:
      typeof track === 'number' && Number.isInteger(track) && track >= 0 && track < trackCount
        ? track
        : defaultAudio.track,
  }
}

export function saveAudio(prefs: AudioPrefs): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(prefs))
  } catch {
    // The mixer remains usable when the browser denies local storage.
  }
}

const mixer = [
  { channel: 'music', label: 'Music', Icon: Music2 },
  { channel: 'ambience', label: 'Bedroom ambience', Icon: CloudRain },
  { channel: 'characters', label: 'Character sounds', Icon: Cat },
  { channel: 'effects', label: 'Factory & UI effects', Icon: Zap },
] as const

export function AudioControls({ prefs, change }: { prefs: AudioPrefs; change: (next: AudioPrefs) => void }) {
  const canPlay = prefs.style !== 'No music'
  const custom = roomPresets.includes(prefs.preset) ? prefs.preset : 'Custom'
  function setPreset(preset: Preset) {
    if (preset === 'Custom') change({ ...prefs, preset })
    else change({ ...prefs, ...mixes[preset], preset, track: 0 })
  }
  function volume(channel: Channel, value: number) {
    change({ ...prefs, volumes: { ...prefs.volumes, [channel]: value }, preset: custom })
  }
  function mute(channel: Channel) {
    change({
      ...prefs,
      enabled: { ...prefs.enabled, [channel]: !prefs.enabled[channel] },
      preset: channel === 'master' ? prefs.preset : custom,
    })
  }
  function nextTrack() {
    const step = prefs.shuffle ? 1 + Math.floor(Math.random() * (trackCount - 1)) : 1
    change({ ...prefs, track: (prefs.track + step) % trackCount })
  }

  return (
    <div className="audio-controls">
      <label className="audio-select">
        <span>Preset</span>
        <select value={prefs.preset} onChange={(event) => setPreset(event.currentTarget.value as Preset)}>
          {presets.map((preset) => (
            <option key={preset}>{preset}</option>
          ))}
        </select>
      </label>

      <section className="audio-mixer" aria-label="Volume mixer">
        <div className="audio-master">
          <div className="audio-master-top">
            <label htmlFor="audio-master">Master volume</label>
            <button
              type="button"
              className="audio-mute-all"
              aria-pressed={!prefs.enabled.master}
              onClick={() => mute('master')}
            >
              {prefs.enabled.master ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
              Mute all
            </button>
          </div>
          <div className="audio-level">
            <input
              id="audio-master"
              type="range"
              min="0"
              max="100"
              value={prefs.volumes.master}
              aria-valuetext={`${prefs.volumes.master}%`}
              onChange={(event) => volume('master', event.currentTarget.valueAsNumber)}
            />
            <output htmlFor="audio-master" aria-hidden>{prefs.volumes.master}%</output>
          </div>
        </div>
        <div className="audio-channels">
          {mixer.map(({ channel, label, Icon }) => (
            <div className="audio-row" key={channel}>
              <label htmlFor={`audio-${channel}`}>
                <Icon aria-hidden />
                {label}
              </label>
              <input
                id={`audio-${channel}`}
                type="range"
                min="0"
                max="100"
                value={prefs.volumes[channel]}
                aria-valuetext={`${prefs.volumes[channel]}%`}
                onChange={(event) => volume(channel, event.currentTarget.valueAsNumber)}
              />
              <output htmlFor={`audio-${channel}`} aria-hidden>{prefs.volumes[channel]}%</output>
              <button
                type="button"
                className="audio-icon"
                aria-label={`Mute ${label.toLowerCase()}`}
                title={`${prefs.enabled[channel] ? 'Mute' : 'Unmute'} ${label.toLowerCase()}`}
                aria-pressed={!prefs.enabled[channel]}
                onClick={() => mute(channel)}
              >
                {prefs.enabled[channel] ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="audio-player">
        <label className="audio-select">
          <span>Music style</span>
          <select
            value={prefs.style}
            onChange={(event) => {
              const style = styles.find((entry) => entry === event.currentTarget.value)
              if (style) change({
                ...prefs,
                style,
                playing: style !== 'No music' && (!canPlay || prefs.playing),
                preset: custom,
                track: 0,
              })
            }}
          >
            {styles.map((style) => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </label>
        <div className="audio-transport" aria-label="Music playback">
          <button
            type="button"
            className="audio-play"
            disabled={!canPlay}
            onClick={() => change({ ...prefs, playing: !prefs.playing })}
          >
            {canPlay && prefs.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {canPlay && prefs.playing ? 'Pause music' : 'Play music'}
          </button>
          <button
            type="button"
            className="audio-icon"
            aria-label="Next track"
            title="Next track"
            disabled={!canPlay}
            onClick={nextTrack}
          >
            <SkipForward aria-hidden />
          </button>
          <button
            type="button"
            className="audio-icon audio-shuffle"
            aria-label="Shuffle"
            title="Shuffle"
            disabled={!canPlay}
            aria-pressed={prefs.shuffle}
            onClick={() => change({ ...prefs, shuffle: !prefs.shuffle })}
          >
            <Shuffle aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}
