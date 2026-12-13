import { Group } from 'three'
import { flat, Model } from './models'
import type { Vec } from './models'

const ivory = '#f0dfcf'
const lavender = '#b4a6b1'
const plum = '#4b3753'
const dark = '#262030'
const wood = '#925e53'
const black = '#26232d'

function plant(model: Model, at: Vec, scale: number, pot: string) {
  const [x, y, z] = at
  model.at([x, y, z], [0, 0, 0], () => {
    const s = scale
    model.part('cup', [0, 0.14 * s, 0], [0.34 * s, 0.28 * s, 0.34 * s], pot)
    model.part('cyl', [0, 0.28 * s, 0], [0.35 * s, 0.065 * s, 0.35 * s], pot)
    model.part('cyl', [0, 0.305 * s, 0], [0.28 * s, 0.03 * s, 0.28 * s], '#46302f')
    for (let i = 0; i < 7; i++) {
      const turn = i * 2.4
      const spread = (0.17 + (i % 3) * 0.047) * s
      const tip: Vec = [Math.sin(turn) * spread, (0.54 + i * 0.041) * s, Math.cos(turn) * spread]
      model.rod([0, 0.3 * s, 0], tip, 0.025 * s, '#34452b')
      model.ball(tip, [0.23 * s, 0.46 * s, 0.055 * s], ['#4d6c43', '#627941', '#7c8e50'][i % 3], [
        0.1,
        turn,
        -0.66,
      ])
    }
  })
}

function books(model: Model, x: number, y: number, z: number) {
  const colors = ['#b66062', '#637c83', '#a27895', '#d6a45e', '#557468']
  colors.forEach((color, index) => {
    const height = [0.32, 0.42, 0.35, 0.39, 0.32][index]
    model.soft([x + index * 0.105, y + height / 2, z], [0.1, height, 0.27], color, [
      0,
      0,
      index === 4 ? -0.16 : 0,
    ])
    model.box([x + index * 0.105, y + 0.065, z + 0.136], [0.068, 0.018, 0.01], ivory)
  })
}

function corkboard(model: Model) {
  const surface = model.palette.artwork(512, 384, (ctx) => {
    ctx.fillStyle = '#835747'
    ctx.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 2000; i++) {
      const x = (i * 179) % 512
      const y = (i * i * 17 + i * 23) % 384
      ctx.fillStyle = ['#9b6850', '#744434', '#8b5843'][i % 3]
      ctx.fillRect(x, y, 2 + (i % 4), 1 + (i % 3))
    }
    const cards = [
      [26, 32, 128, 155, -0.11],
      [179, 17, 108, 111, 0.12],
      [318, 30, 146, 134, -0.03],
      [29, 215, 139, 121, 0.08],
      [196, 166, 138, 178, -0.12],
      [355, 197, 127, 152, 0.13],
    ]
    cards.forEach(([x, y, width, height, rotation], index) => {
      ctx.save()
      ctx.translate(x + width / 2, y + height / 2)
      ctx.rotate(rotation)
      ctx.translate(-width / 2, -height / 2)
      ctx.fillStyle = '#53354980'
      ctx.fillRect(4, 8, width, height)
      ctx.fillStyle = ['#ecceae', '#d7a8ab', '#f2deba', '#a8b6ae', '#f2cea6', '#d8bdd3'][index]
      ctx.fillRect(0, 0, width, height)
      if (index % 2 === 0) {
        ctx.fillStyle = ['#522e55', '#9589ab', '#4d7477'][index / 2]
        ctx.fillRect(10, 12, width - 20, height - 36)
        ctx.fillStyle = '#efc997'
        ctx.beginPath()
        ctx.arc(width * 0.7, height * 0.3, 14, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#c3878b'
        ctx.beginPath()
        ctx.moveTo(10, height - 30)
        ctx.lineTo(width * 0.4, height * 0.35)
        ctx.lineTo(width * 0.65, height * 0.65)
        ctx.lineTo(width * 0.77, height * 0.48)
        ctx.lineTo(width - 10, height - 24)
        ctx.closePath()
        ctx.fill()
      } else {
        for (let row = 0; row < 5; row++) {
          ctx.fillStyle = row === 0 ? '#805b70' : '#6c4a625b'
          ctx.fillRect(15, 25 + row * 13, (width - 28) * (0.56 + (row % 3) * 0.16), 3)
        }
      }
      ctx.fillStyle = '#cc735a'
      ctx.beginPath()
      ctx.arc(width / 2, 6, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })
  })
  model.soft([-3.57, 2.56, -3.23], [1.8, 1.27, 0.13], '#6f4e56')
  model.soft([-3.57, 2.56, -3.145], [1.68, 1.15, 0.055], '#b07e64')
  model.part('plane', [-3.57, 2.56, -3.11], [1.56, 1.06, 1], surface)
}

function clockAndPrints(model: Model) {
  const clock = model.palette.artwork(256, 96, (ctx) => {
    ctx.fillStyle = '#392b4e'
    ctx.fillRect(0, 0, 256, 96)
    ctx.fillStyle = '#f2d3ff'
    ctx.shadowColor = '#d96aff'
    ctx.shadowBlur = 15
    ctx.font = '700 65px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('6:30', 128, 53)
  })
  model.soft([-1.13, 3.16, -3.18], [0.91, 0.35, 0.16], '#4a305a')
  model.part('plane', [-1.13, 3.16, -3.085], [0.8, 0.28, 1], clock)
  model.part('plane', [-1.13, 3.16, -3.105], [2.12, 1.13, 1], model.palette.radial('#c449ff', 0.36, true))
  const print = model.palette.artwork(200, 256, (ctx) => {
    ctx.fillStyle = '#e1b5ab'
    ctx.fillRect(0, 0, 200, 256)
    ctx.fillStyle = '#be899f'
    ctx.fillRect(13, 14, 174, 226)
    ctx.fillStyle = '#edc4ad'
    ctx.beginPath()
    ctx.arc(133, 72, 30, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#8f678a', '#674664', '#513a55'][i]
      ctx.beginPath()
      ctx.moveTo(13, 159 + i * 30)
      ctx.lineTo(52 + i * 32, 98 + i * 29)
      ctx.lineTo(123 + i * 14, 172 + i * 19)
      ctx.lineTo(187, 133 + i * 23)
      ctx.lineTo(187, 240)
      ctx.lineTo(13, 240)
      ctx.fill()
    }
  })
  model.at([-1.75, 3.89, -3.23], [0, 0, 0.045], () => {
    model.soft([0, 0, 0], [0.67, 0.84, 0.1], wood)
    model.part('plane', [0, 0, 0.06], [0.58, 0.74, 1], print)
  })
  for (const [index, color] of ['#a84952', '#383445'].entries()) {
    model.at([0.03 + index * 0.53, 3.29 + index * 0.08, -3.18], [0.43, 0.2, -0.18 + index * 0.35], () => {
      model.ball([0, 0, 0], [0.33, 0.37, 0.22], color)
      model.ball([0, -0.15, 0.095], [0.34, 0.12, 0.24], color)
      model.ball([0, 0.18, 0], [0.065, 0.052, 0.07], color)
    })
  }
}

function shell(model: Model) {
  const floor = model.palette.artwork(1024, 768, (ctx) => {
    ctx.fillStyle = '#69505b'
    ctx.fillRect(0, 0, 1024, 768)
    const colors = ['#755767', '#795c62', '#835f68', '#735461', '#6a4e5b']
    for (let row = 0; row < 17; row++) {
      for (let tile = -1; tile < 6; tile++) {
        const x = tile * 212 + (row % 3) * 71
        const y = row * 46
        ctx.fillStyle = colors[(row * 7 + tile + 10) % colors.length]
        ctx.fillRect(x + 1, y + 1, 210, 44)
        for (let stroke = 0; stroke < 12; stroke++) {
          const line = y + 4 + stroke * 3.1
          const left = x + ((stroke * 19 + row * 11) % 160)
          ctx.strokeStyle = stroke % 3 === 0 ? '#42313e2e' : '#d8b4931e'
          ctx.beginPath()
          ctx.moveTo(left, line)
          ctx.bezierCurveTo(left + 24, line - 3, left + 47, line + 4, Math.min(x + 211, left + 90), line)
          ctx.stroke()
        }
      }
    }
  })
  model.soft([0, -0.19, 0.08], [10.6, 0.36, 7.26], '#4c3b55')
  model.box([0, -0.015, 0.08], [10.36, 0.08, 7.09], '#725464')
  model.part('plane', [0, 0.027, 0.08], [10.34, 7.07, 1], floor, flat)
  model.soft([0, 2.27, -3.51], [10.52, 4.59, 0.27], '#a886a0')
  model.soft([-5.22, 2.27, -1.25], [0.25, 4.59, 4.53], '#947994')
  model.soft([0, 0.18, -3.32], [10.35, 0.26, 0.087], '#d2aeb6')
  model.soft([-5.07, 0.18, -1.21], [0.08, 0.26, 4.22], '#c29fb4')
  model.soft([0, 4.57, -3.485], [10.5, 0.12, 0.305], '#c19bb8')
  model.soft([-5.22, 4.57, -1.24], [0.285, 0.12, 4.59], '#ae8eb0')
  model.soft([-5.19, 2.28, 1.035], [0.29, 4.59, 0.12], '#ad90a9')
  model.soft([5.25, 2.28, -3.5], [0.1, 4.59, 0.26], '#c5a2b5')
}

function rug(model: Model) {
  const texture = model.palette.artwork(768, 320, (ctx) => {
    ctx.fillStyle = '#a06571'
    ctx.fillRect(0, 0, 768, 320)
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = i % 4 ? '#f9b3a61d' : '#5e34502c'
      ctx.fillRect((i * 317) % 768, (i * i * 13 + i) % 320, 3, 1)
    }
    for (const [inset, color, width] of [
      [7, '#deaa96', 5],
      [15, '#6e4059', 3],
      [24, '#d08c86', 6],
      [32, '#e1a892', 2],
    ] as const) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.strokeRect(inset, inset, 768 - inset * 2, 320 - inset * 2)
    }
    for (let y = 52; y < 286; y += 39) {
      for (let x = 54; x < 727; x += 48) {
        ctx.strokeStyle = '#e3ac936d'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(x - 12, y)
        ctx.lineTo(x, y - 12)
        ctx.lineTo(x + 12, y)
        ctx.lineTo(x, y + 12)
        ctx.closePath()
        ctx.stroke()
        ctx.fillStyle = '#743e5b70'
        ctx.fillRect(x - 2, y - 2, 4, 4)
      }
    }
  })
  model.soft([-0.52, 0.056, 1.05], [8.0, 0.06, 3.25], '#8c5569')
  model.part('plane', [-0.52, 0.089, 1.05], [7.97, 3.23, 1], texture, flat)
}

function lampAndFan(model: Model) {
  model.at([-4.68, 0.03, -2.62], [0, 0, 0], () => {
    model.part('cyl', [0, 0.048, 0], [0.55, 0.1, 0.55], '#493747')
    model.part('cyl', [0, 1.41, 0], [0.057, 2.75, 0.057], '#453349')
    model.part('cup', [0, 2.95, 0], [0.69, 0.39, 0.69], '#f5aa74')
    model.ball([0, 3.09, 0], [0.65, 0.145, 0.65], model.palette.glow('#ffbb70', 2.1))
    model.ball([0, 2.78, 0], [0.33, 0.22, 0.33], '#d78a67')
    model.part('plane', [0, 2.92, 0.16], [1.7, 1.85, 1], model.palette.radial('#ff9947', 0.42, true))
  })
  model.at([-3.86, 0.04, -0.9], [-0.11, 0.17, 0], () => {
    const fan = '#bfc4dd'
    model.part('cyl', [0, 0.08, 0], [0.76, 0.15, 0.73], '#9a9ebd')
    model.part('cyl', [0, 0.66, 0], [0.088, 1.15, 0.088], fan)
    model.ball([0, 1.39, 0.006], [0.7, 0.7, 0.125], '#7c7898')
    model.part('wire', [0, 1.39, 0.068], [0.98, 0.98, 2], fan)
    for (let i = 0; i < 28; i++) {
      const turn = (Math.PI * 2 * i) / 28
      model.rod(
        [0, 1.39, 0.128],
        [0.455 * Math.cos(turn), 1.39 + 0.455 * Math.sin(turn), 0.089],
        0.012,
        '#bab6cb',
      )
    }
    for (const radius of [0.33, 0.57, 0.77]) {
      model.part('wire', [0, 1.39, 0.128], [radius, radius, 0.5], '#c9bfd0')
    }
    model.ball([0, 1.39, 0.139], [0.31, 0.31, 0.08], fan)
    model.ball([0, 1.39, 0.179], [0.195, 0.195, 0.028], '#9890b2')
  })
  const blades = new Model(model.palette)
  for (let i = 0; i < 3; i++) {
    const turn = (Math.PI * 2 * i) / 3
    blades.ball([Math.cos(turn) * 0.156, Math.sin(turn) * 0.156, 0], [0.32, 0.16, 0.05], '#d3b7c7', [
      0,
      0,
      turn + 0.56,
    ])
  }
  const rotor = blades.build(false)
  rotor.position.set(0, 1.39, 0.075)
  const mount = new Group()
  mount.position.set(-3.86, 0.04, -0.9)
  mount.rotation.set(-0.11, 0.17, 0)
  mount.add(rotor)
  return { mount, rotor }
}

function monitor(model: Model) {
  const statusLight = model.palette.glow('#7cd8be')
  const screen = model.palette.artwork(512, 320, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 512, 320)
    bg.addColorStop(0, '#392960')
    bg.addColorStop(1, '#794e9c')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 320)
    ctx.fillStyle = '#57416c'
    ctx.fillRect(0, 17, 146, 303)
    ctx.fillStyle = '#8f69ad'
    ctx.fillRect(168, 47, 320, 94)
    ctx.fillStyle = '#a987bf'
    ctx.fillRect(168, 156, 320, 103)
    ctx.fillStyle = '#684d79'
    ctx.fillRect(168, 273, 320, 28)
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = ['#e5aa9b', '#85c7b9', '#e8ceaa'][i % 3]
      ctx.beginPath()
      ctx.arc(16, 52 + i * 23, 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f2d5f577'
      ctx.fillRect(26, 50 + i * 23, 45 + (i % 3) * 15, 3)
    }
    ctx.fillStyle = '#f6d1a7'
    ctx.font = '700 23px sans-serif'
    ctx.fillText('Study Factory', 184, 76)
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i === 5 ? '#a5e5c4' : '#f2d5f577'
      ctx.fillRect(185, i < 3 ? 92 + i * 12 : 170 + (i - 3) * 15, 90 + (i % 4) * 37, 4)
    }
  })
  model.at([-1.58, 1.49, -2.94], [0, 0.14, 0], () => {
    model.soft([0, 0.065, 0.09], [0.67, 0.055, 0.38], '#584758')
    model.soft([0, 0.32, -0.01], [0.14, 0.5, 0.16], '#5c4a5d')
    model.soft([0, 0.7, 0], [1.78, 1.1, 0.14], '#423248')
    model.soft([0, 0.71, 0.077], [1.67, 0.99, 0.038], '#594365')
    model.part('plane', [0, 0.711, 0.103], [1.58, 0.9, 1], screen)
    model.ball([0.72, 0.205, 0.104], [0.023, 0.023, 0.01], statusLight)
    model.soft([0, 1.28, 0.05], [1.52, 0.092, 0.14], '#684d54')
    model.soft([0, 1.268, 0.132], [1.45, 0.032, 0.021], model.palette.glow('#ffaa68', 3.4))
  })
  return statusLight
}

function desk(model: Model) {
  model.soft([-1.76, 1.43, -2.62], [3.43, 0.16, 1.28], '#f4dfc9')
  for (let i = 0; i < 2; i++) {
    const x = -3.23 + 2.99 * i
    model.soft([x, 0.72, -2.68], [0.14, 1.33, 0.15], ivory)
    model.soft([x, 0.1, -2.69], [0.25, 0.13, 0.96], ivory)
  }
  model.soft([-2.73, 0.49, -2.65], [0.64, 0.87, 0.83], wood)
  for (let i = 0; i < 3; i++) {
    model.soft([-2.73, 0.23 + i * 0.26, -2.215], [0.58, 0.22, 0.044], '#a77763')
    model.soft([-2.73, 0.25 + i * 0.26, -2.185], [0.17, 0.033, 0.038], '#58404a')
  }
  model.soft([-3.43, 0.46, -2.43], [0.42, 0.82, 0.65], '#3e3448')
  model.soft([-3.43, 0.76, -2.09], [0.17, 0.035, 0.02], model.palette.glow('#73b6ff'))
  const statusLight = monitor(model)
  plant(model, [-3.05, 1.51, -2.84], 1.14, '#c99582')
  model.at([-1.6, 1.53, -2.24], [0, -0.06, 0], () => {
    model.soft([0, 0.018, 0], [1.11, 0.057, 0.39], '#6e5266')
    for (let row = 0; row < 4; row++) {
      for (let key = 0; key < 14; key++) {
        model.soft([-0.47 + key * 0.072, 0.054, -0.122 + row * 0.083], [0.058, 0.02, 0.063], '#aa8f9d')
      }
    }
    model.soft([0.74, 0.045, 0], [0.23, 0.08, 0.35], '#8c6374')
    model.box([0.74, 0.087, -0.04], [0.016, 0.014, 0.08], '#d4abae')
  })
  model.at([-2.42, 1.51, -2.17], [0, 0, 0], () => {
    model.part('cup', [0, 0.24, 0], [0.218, 0.48, 0.218], '#345d69')
    model.part('cyl', [0, 0.486, 0], [0.222, 0.057, 0.222], '#bbb5ac')
    model.part('cyl', [0, 0.527, 0], [0.12, 0.05, 0.12], '#638285')
    model.ball([0, 0.26, 0.107], [0.105, 0.105, 0.018], '#b8b6a3')
  })
  model.at([-2.83, 1.54, -2.22], [0, -0.19, 0], () => {
    model.soft([0, 0.018, 0], [0.45, 0.058, 0.3], '#8d6679')
    model.soft([-0.03, 0.076, 0], [0.38, 0.063, 0.28], '#c08b80')
    model.soft([-0.03, 0.194, 0], [0.18, 0.18, 0.18], model.palette.glow('#91d88b'))
  })
  model.soft([-0.46, 1.527, -2.37], [0.37, 0.038, 0.48], ivory, [0, 0.23, 0])
  model.soft([-0.46, 1.55, -2.37], [0.038, 0.028, 0.34], '#9b647c', [0, 0.64, 0])
  return statusLight
}

function storage(model: Model) {
  model.soft([2.62, 1.77, -3.294], [3.3, 3.47, 0.17], '#c095a1')
  model.box([2.62, 1.78, -3.192], [3.14, 3.29, 0.06], '#a8879b')
  for (let i = 0; i < 2; i++) {
    const x = 1.83 + i * 1.54
    model.soft([x, 1.78, -3.148 + i * 0.051], [1.54, 3.22, 0.075], i ? '#ddbdba' : '#cfb0b9')
    for (const y of [0.8, 2.37]) {
      model.soft(
        [x, y, -3.077 + i * 0.051],
        [1.25, y === 0.8 ? 1.12 : 1.73, 0.032],
        i ? '#d8b7b7' : '#caa7b5',
      )
    }
    model.soft([x + (i ? -0.46 : 0.5), 1.48, -3.05 + i * 0.051], [0.096, 0.29, 0.045], '#8d687e')
  }
  model.soft([2.61, 3.45, -3.13], [3.27, 0.105, 0.16], '#deb7ba')
  model.soft([2.61, 0.14, -3.13], [3.27, 0.1, 0.16], '#d4a7ae')
  model.at([4.57, 0.07, -2.1], [0, -0.1, 0], () => {
    model.soft([0, 0.63, 0], [1.14, 1.25, 0.79], '#8e5f64')
    model.soft([0, 1.27, 0], [1.24, 0.14, 0.88], '#c89385')
    for (let i = 0; i < 2; i++) {
      model.soft([0, 0.35 + i * 0.49, 0.414], [1.04, 0.44, 0.078], '#b17c78')
      model.soft([0, 0.36 + i * 0.49, 0.477], [0.22, 0.055, 0.055], '#e9b493')
    }
    plant(model, [0.26, 1.34, -0.08], 1.4, '#9b7a96')
    books(model, -0.47, 1.34, 0.065)
  })
  model.at([4.34, 3.55, -3.065], [0, 0, 0], () => {
    model.soft([0, 0, 0], [1.49, 0.12, 0.48], wood)
    books(model, -0.51, 0.06, 0)
    plant(model, [0.45, 0.06, 0.01], 0.92, '#c38478')
    for (let i = 0; i < 9; i++) {
      model.ball(
        [0.5 - i * 0.064, -i * 0.09, 0.255 + i * 0.013],
        [0.135, 0.23, 0.07],
        i % 2 ? '#786047' : '#8d7760',
        [0, 0.15 * i, i % 2 ? -0.5 : 0.62],
      )
    }
  })
}

function bed(model: Model) {
  model.at([3.77, 0.04, 1.16], [0, 0.015, 0], () => {
    for (const x of [-1.2, 1.2]) {
      for (const z of [-1.51, 1.72]) {
        model.soft([x, 0.17, z], [0.25, 0.32, 0.25], '#694854')
      }
    }
    model.soft([0, 0.34, 0.13], [2.77, 0.29, 3.79], '#896576')
    model.soft([0, 0.55, 0.13], [2.72, 0.37, 3.7], '#9f7d91')
    model.soft([0, 0.83, -1.65], [2.9, 1.44, 0.32], '#846175')
    for (let tile = 0; tile < 5; tile++) {
      model.soft([-1.095 + tile * 0.548, 0.96, -1.45], [0.51, 0.99, 0.12], '#977184')
    }
    model.soft([0, 0.76, 0.46], [2.77, 0.31, 3.15], '#38324e')
    const patches = ['#4d405c', '#483a57', '#443952', '#50415f', '#493a57']
    for (let row = 0; row < 5; row++) {
      for (let tile = 0; tile < 4; tile++) {
        model.soft(
          [-1.01 + tile * 0.665, 0.902 + ((row + tile) % 3) * 0.013, -0.79 + row * 0.605],
          [0.71, 0.215, 0.66],
          patches[(row * 3 + tile) % patches.length],
          [0.017 * (row % 2), 0, 0.022 * (tile - 2)],
        )
      }
    }
    model.soft([-1.3, 0.79, 0.46], [0.21, 0.37, 3.03], '#50415f')
    model.soft([1.31, 0.79, 0.46], [0.22, 0.37, 3.03], '#463653')
    model.soft([0, 0.78, 1.96], [2.64, 0.39, 0.19], '#493854')
    model.soft([-0.63, 0.95, -1.1], [1.24, 0.31, 0.67], '#5b4764', [0.21, 0.11, 0.06])
    model.soft([0.67, 0.97, -1.09], [1.36, 0.34, 0.66], '#765a78', [0.24, -0.17, -0.06])
    model.soft([0.68, 0.98, -0.72], [0.79, 0.24, 0.43], '#b37c8c', [0.16, 0.26, 0.22])
  })
}

function chair(model: Model) {
  model.at([-1.02, 0.05, -1.42], [0, -0.63, 0], () => {
    model.part('cyl', [0, 0.43, 0], [0.11, 0.67, 0.11], '#5f5366')
    for (let i = 0; i < 5; i++) {
      const turn = (i * Math.PI * 2) / 5
      const x = Math.cos(turn) * 0.46
      const z = Math.sin(turn) * 0.46
      model.rod([0, 0.14, 0], [x, 0.1, z], 0.073, '#a19aa8')
      model.ball([x, 0.078, z], [0.138, 0.132, 0.138], dark)
    }
    model.soft([0, 0.81, 0.04], [0.85, 0.16, 0.81], '#ada4af')
    model.soft([0, 0.887, 0.025], [0.75, 0.13, 0.74], '#716879')
    model.soft([0, 1.28, 0.375], [0.8, 0.93, 0.18], '#ae9eac', [0.17, 0, 0])
    model.soft([0, 1.31, 0.47], [0.72, 0.81, 0.074], '#746979', [0.17, 0, 0])
    model.soft([0, 1.77, 0.53], [0.46, 0.25, 0.17], '#a99dab', [0.16, 0, 0])
    for (const x of [-0.449, 0.449]) {
      model.rod([x, 0.86, 0.16], [x, 1.12, 0.06], 0.079, lavender)
      model.soft([x, 1.12, 0.02], [0.15, 0.066, 0.49], '#a89cac')
    }
  })
}

export function furnish(model: Model) {
  shell(model)
  rug(model)
  corkboard(model)
  clockAndPrints(model)
  const { mount, rotor } = lampAndFan(model)
  const statusLight = desk(model)
  chair(model)
  storage(model)
  bed(model)
  const shade = model.palette.radial('#3b2744', 0.4)
  model.part('plane', [-1.48, 0.033, -2.29], [4.02, 2.16, 1], shade, flat)
  model.part('plane', [-3.87, 0.034, -0.87], [1.32, 1.22, 1], shade, flat)
  model.part('plane', [3.69, 0.038, 1.15], [3.65, 4.29, 1], shade, flat)
  model.part(
    'plane',
    [-4.13, 0.038, -1.91],
    [3.05, 3.0, 1],
    model.palette.radial('#414cff', 0.43, true),
    flat,
  )
  model.part('plane', [-4.05, 1.04, -3.357], [3.11, 2.17, 1], model.palette.radial('#473bff', 0.3, true))
  model.part('plane', [-4.31, 2.8, -3.35], [2.95, 2.75, 1], model.palette.radial('#ff9b6b', 0.42, true))
  model.soft([-4.81, 0.4, -3.245], [0.15, 0.24, 0.06], '#c5a6b2')
  model.soft([-4.81, 0.4, -3.205], [0.04, 0.11, 0.037], black)
  model.path(
    [
      [-4.81, 0.39, -3.17],
      [-4.8, 0.1, -3.12],
      [-4.52, 0.045, -3.0],
      [-4.4, 0.045, -2.67],
    ],
    0.029,
    plum,
  )
  return {
    root: mount,
    pose(time: number, reducedMotion: boolean) {
      rotor.rotation.z = reducedMotion ? 0 : time * 3.8
      statusLight.emissiveIntensity = reducedMotion ? 2 : 2 + Math.sin(time * 1.2) * 0.35
    },
  }
}
