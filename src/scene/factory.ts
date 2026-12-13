import { flat, Model } from './models'
import type { Palette, Vec } from './models'

const metal = '#766479'
const tread = '#5b4b5c'
const skin = '#ab8583'
const trim = '#ce9a83'
const black = '#423546'

const colors = ['#ffb663', '#ee9b8d', '#68cbf2', '#ffb471', '#8fd6a6', '#ffc873']
const stationNames = ['Source', 'Attempt', 'Diagnose', 'Repair', 'Retest', 'Retain']
export const lineOrigin: Vec = [-1.76, 0.095, 1.31]
export const lineAngle = 0.47
export const stationXs = [-2.96, -1.78, -0.59, 0.59, 1.78, 2.96]
export const lineWorkers = [
  { job: 'builder', station: 0 },
  { job: 'inspector', station: 1 },
  { job: 'engineer', station: 2 },
  { job: 'archivist', station: 4 },
] as const

export function stationCube(index: number): Vec {
  return [stationXs[index] + 0.3, index === 3 || index === 5 ? 0.78 : 0.72, 0.095]
}

function sign(model: Model, index: number) {
  const labels = model.palette.artwork(256, 96, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 256, 96)
    bg.addColorStop(0, '#554059')
    bg.addColorStop(1, '#302735')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 256, 96)
    ctx.strokeStyle = '#ad8290'
    ctx.lineWidth = 2
    ctx.strokeRect(5, 5, 246, 86)
    ctx.fillStyle = colors[index]
    ctx.fillRect(22, 21, 11, 55)
    ctx.font = 'bold 34px sans-serif'
    ctx.fillStyle = '#ffdebb'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(stationNames[index], 50, 51)
  })
  model.soft([0, 0.299, 0.42], [1.006, 0.366, 0.12], '#956c76')
  model.soft([0, 0.299, 0.483], [0.941, 0.31, 0.05], black)
  model.part('plane', [0, 0.299, 0.513], [0.893, 0.255, 1], labels)
}

function cabinet(model: Model, index: number) {
  const accent = colors[index]
  model.soft([0, 0.638, -0.38], [0.94, 0.96, 0.18], metal)
  model.soft([0, 1.063, -0.073], [1.037, 0.17, 0.71], skin)
  model.soft([0, 1.028, 0.285], [0.865, 0.065, 0.064], trim)
  model.soft([0, 1.03, 0.322], [0.45, 0.033, 0.017], model.palette.glow(accent))
  for (const x of [-0.42, 0.42]) {
    model.soft([x, 0.819, 0.18], [0.135, 0.52, 0.3], skin)
    model.soft([x, 0.721, 0.343], [0.089, 0.1, 0.017], trim)
  }
  for (const x of [-0.29, 0.29]) {
    model.soft([x, 1.157, -0.078], [0.09, 0.051, 0.195], tread)
    model.rod([x, 1.076, 0.11], [x, 1.076, -0.27], 0.036, trim)
  }
  model.soft([0, 1.168, 0.069], [0.36, 0.035, 0.25], metal)
  for (let slot = 0; slot < 4; slot++) {
    model.soft([-0.116 + slot * 0.074, 1.194, 0.077], [0.041, 0.023, 0.141], trim)
  }
  model.soft([0.385, 1.111, 0.23], [0.047, 0.026, 0.05], model.palette.glow('#f29380'))
  for (let box = 0; box < 2; box++) {
    model.soft([-0.17 + box * 0.185, 0.625, -0.11], [0.15, 0.081, 0.166], accent)
  }
}

export function makeLine(palette: Palette) {
  const model = new Model(palette)
  model.part('plane', [0, 0.003, 0], [7.88, 1.91, 1], palette.radial('#4d2a42', 0.68), flat)
  // Raised service aisle keeps the workers off the moving belt and out of the cabinets.
  model.soft([0, 0.49, -0.95], [6.86, 0.18, 0.88], '#855e59')
  for (const x of [-3, -1, 1, 3]) model.soft([x, 0.21, -1.02], [0.23, 0.42, 0.53], metal)
  model.soft([0, 0.25, -0.015], [7.09, 0.42, 0.79], black)
  for (const side of [-1, 1]) {
    model.soft([0, 0.514, side * 0.333], [7.08, 0.092, 0.084], metal)
    model.soft([0, 0.564, side * 0.333], [7.08, 0.025, 0.071], '#a58a8f')
  }
  for (let roller = 0; roller < 56; roller++) {
    const x = -3.39 + roller * 0.123
    model.rod([x, 0.489, -0.29], [x, 0.489, 0.29], 0.077, roller % 4 === 0 ? '#847385' : '#726374')
  }
  stationXs.forEach((x, index) => {
    model.at([x, 0, 0], [0, 0, 0], () => {
      model.soft([0, 0.224, -0.013], [1.063, 0.464, 0.919], metal)
      model.soft([0, 0.456, -0.017], [1.095, 0.132, 0.918], skin)
      model.soft([0, 0.529, -0.015], [1.05, 0.026, 0.85], '#bc928a')
      model.soft([0.15, 0.549, 0.05], [0.69, 0.049, 0.68], tread)
      for (let slot = 0; slot < 7; slot++) {
        model.soft([-0.14 + slot * 0.102, 0.575, 0.057], [0.073, 0.02, 0.624], '#877287')
      }
      for (const side of [-1, 1]) {
        model.soft([side * 0.418, 0.11, 0], [0.14, 0.195, 0.71], black)
        model.rod([side * 0.467, 0.449, 0.421], [side * 0.467, 0.449, 0.473], 0.047, trim)
      }
      sign(model, index)
      if (index === 3 || index === 5) cabinet(model, index)
      if (index === 0) {
        model.soft([-0.395, 0.632, -0.265], [0.15, 0.2, 0.16], '#a18176')
        model.soft([-0.397, 0.744, -0.265], [0.17, 0.046, 0.17], trim)
      }
      if (index > 0) {
        model.path(
          [
            [-0.593, 0.361, 0.46],
            [-0.547, 0.3, 0.465],
            [-0.593, 0.246, 0.46],
          ],
          0.025,
          '#d7b5aa',
        )
      }
    })
  })
  return model.build(true)
}

export function makeCube(palette: Palette, tone: string, size: number) {
  const model = new Model(palette)
  const main = palette.glow(tone, 0.94)
  const rails = palette.glow('#ffdeb0', 1.8)
  model.soft([0, 0, 0], [size, size, size], main)
  const half = size * 0.49
  for (const a of [-half, half]) {
    for (const b of [-half, half]) {
      model.rod([-half, a, b], [half, a, b], 0.012, rails)
      model.rod([a, -half, b], [a, half, b], 0.012, rails)
      model.rod([a, b, -half], [a, b, half], 0.012, rails)
    }
  }
  for (const turn of [0, Math.PI / 2]) {
    model.at([0, 0, 0], [0, turn, 0], () => {
      const front = half + 0.005
      model.path(
        [
          [-half * 0.48, 0, front],
          [0, half * 0.48, front],
          [half * 0.48, 0, front],
          [0, -half * 0.48, front],
          [-half * 0.48, 0, front],
        ],
        0.013,
        rails,
      )
      model.ball([0, 0, front], [0.033, 0.033, 0.01], rails)
    })
  }
  return model.build(false)
}

export function workingLight(palette: Palette) {
  const model = new Model(palette)
  const light = palette.glow('#ffe08c', 2.1)
  model.soft([0, 0, 0], [0.725, 0.041, 0.033], light)
  model.part('plane', [0, 0.014, 0.003], [1.22, 0.565, 1], palette.radial('#ff9a58', 0.55, true))
  return model.build(false)
}

export function makeBelt(palette: Palette) {
  const model = new Model(palette)
  for (let i = 0; i < 35; i++) {
    model.soft([-3.4 + i * 0.196, 0.59, 0.28], [0.09, 0.015, 0.052], '#dbaa7b')
  }
  return model.build(false)
}
