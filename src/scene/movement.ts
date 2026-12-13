import { lineWorkers, stationXs } from './factory'
import type { RoomProps } from './props'

const processingActions = new Set<RoomProps['eventAction']>(['start', 'answer', 'next', 'diagnose'])

export function startsFactoryProcessing(previousId: string, eventId: string, action: RoomProps['eventAction']) {
  return previousId !== eventId && processingActions.has(action)
}

// World coordinates. The one gap between the bed and the line is the only
// north/south crossing. Bed access is a short jump, never a floor-level shortcut.
type Action = 'sleep' | 'sit' | 'groom' | 'stretch' | 'look' | 'walk' | 'jump'
type Stop = [action: Action, seconds: number, x: number, z: number, height: number, facing?: number]
const bed = 1.065
const rug = 0.09
const floor = 0.03
const route: Stop[] = [
  ['sleep', 2.4, 3.61, 1.85, bed, 0.2],
  ['stretch', 2.2, 3.61, 1.85, bed, -1.24],
  ['walk', 0.81, 2.97, 2.05, bed],
  ['jump', 0.74, 1.54, 2.32, rug],
  ['walk', 1.36, 0.22, 2.29, rug],
  ['sit', 2.7, 0.22, 2.29, rug, -0.5],
  ['groom', 3.5, 0.22, 2.29, rug, -0.5],
  ['walk', 1.9, -1.45, 2.98, floor],
  ['look', 1.75, -1.45, 2.98, floor, -2.68],
  ['walk', 2.08, 0.49, 2.34, rug],
  ['walk', 1.6, 1.74, 1.32, rug],
  ['walk', 2.85, 1.74, -1.46, floor],
  ['walk', 1.35, 0.42, -1.54, floor],
  ['sit', 3.3, 0.42, -1.54, floor, -1.5],
  ['walk', 1.36, 1.74, -1.46, floor],
  ['walk', 3.28, 1.74, 1.89, rug],
  ['look', 1.45, 1.74, 1.89, rug, 0.16],
  ['jump', 0.78, 3.04, 2.05, bed],
  ['walk', 0.76, 3.61, 1.85, bed],
  ['sit', 1.9, 3.61, 1.85, bed, -0.79],
  ['sleep', 6.6, 3.61, 1.85, bed, 0.2],
]

function turn(current: number, target: number, dt: number) {
  const diff = target - current
  return current + Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 10))
}

export function createCat() {
  let index = 0
  let elapsed = 0
  let lap = 0
  const cat = {
    x: route[0][2], y: bed, z: route[0][3], yaw: -1.24, stride: 0,
    sitting: 0, walking: 0, action: 'sleep' as Action, progress: 0,
    step(dt: number) {
      // Alternate a shorter visit to the desk with a longer grooming break.
      const rate = lap % 2 === 0 ? 1 : route[index][0] === 'sit' ? 1.45 : 0.88
      dt *= rate
      elapsed += dt
      if (elapsed >= route[index][1]) {
        elapsed -= route[index][1]
        index = (index + 1) % route.length
        if (!index) lap++
      }
      const [action, seconds, x, z, height, facing] = route[index]
      const from = route[(index + route.length - 1) % route.length]
      const t = elapsed / seconds
      const dx = x - from[2]
      const dz = z - from[3]
      const distance = Math.hypot(dx, dz)
      const next = route[(index + 1) % route.length]
      const turning = !distance && next[2] !== x && seconds - elapsed < 0.38
      const yaw = turning ? Math.atan2(next[2] - x, next[3] - z) : facing ?? Math.atan2(dx, dz)
      cat.yaw = turn(cat.yaw, yaw, dt)
      cat.action = action
      cat.progress = t
      cat.x = from[2] + dx * t
      cat.z = from[3] + dz * t
      cat.y = from[4] + (height - from[4]) * t
      if (action === 'jump') cat.y += 0.66 * 4 * t * (1 - t)
      else if (action === 'walk') {
        if (height !== bed) cat.y = cat.z >= -0.575 && cat.z <= 2.675 ? rug : floor
        cat.stride += dt * distance / seconds * (2 * Math.PI / 0.9)
      }
      const blend = 1 - Math.exp(-dt * 12)
      cat.walking += (Number(action === 'walk') - cat.walking) * blend
      cat.sitting += (Number(action === 'sit' || action === 'groom') - cat.sitting) * blend
    },
  }
  return cat
}

// Each event moves the assigned worker to the station. Neighbors make room
// in the same order so nobody has to walk through another kitten.
const assignments = [
  [0, 1.18, 2.45, 4.77],
  [1, 2.57, 3.77, 5],
  [0.3, 2, 3.55, 4.9],
  [0, 1.22, 3, 4.4],
  [0.16, 1.42, 2.62, 4],
  [0.3, 1.52, 3.1, 5],
]
const responsible = [0, 0, 1, 2, 3, 3]
export const walkZ = -0.95
export const walkY = 0.58
export const lineScale = 0.875

export function createCrew() {
  return lineWorkers.map(({ station }, i) => {
    const worker = {
      x: stationXs[station], yaw: 0, walking: 0, working: 0, stride: 0,
      step(dt: number, time: number, destination: number, mood: RoomProps['mood']) {
        const assigned = responsible[destination] === i && mood !== 'idle' && mood !== 'resting'
        const base = stationXs[0] + assignments[destination][i] * (stationXs[1] - stationXs[0])
        // Short, staggered trips to the edge of each work area between tasks.
        const phase = (time + i * 2.1) % (6.9 + i * 0.53)
        const wander = phase < 2.5 ? Math.sin(phase * Math.PI / 2.5) : 0
        const target = assigned ? base : base + (base > 0 ? -1 : 1) * wander * 0.32
        const offset = target - worker.x
        const travel = Math.sign(offset) * Math.min(Math.abs(offset), dt * 1.56)
        worker.x += travel
        worker.stride += Math.abs(travel) * (2 * Math.PI * lineScale / 0.62)
        const speed = dt > 0 ? Math.min(1, Math.abs(travel) / dt) : 0
        worker.walking += (speed - worker.walking) * (1 - Math.exp(-dt * 16))
        const atWork = assigned && Math.abs(offset) < 0.12
        worker.working += (Number(atWork) - worker.working) * (1 - Math.exp(-dt * 7))
        const heading = speed > 0.18 ? Math.sign(travel) * 1.38 : atWork ? 0.15 : -0.12
        worker.yaw = turn(worker.yaw, heading, dt)
      },
    }
    return worker
  })
}
