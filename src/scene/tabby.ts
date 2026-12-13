import { Group } from 'three'
import { Model } from './models'
import type { Palette, Vec } from './models'

const orange = '#d8854c'
const copper = '#ca7749'
const stripes = '#a95c46'
const cheeks = '#e49348'
const ginger = '#e78a40'
const ink = '#59383f'
const tau = 2 * Math.PI

type TabbyAction = 'idle' | 'groom' | 'stretch'

function makeBody(palette: Palette) {
  const model = new Model(palette)
  const width = 0.29
  const height = 0.25
  const length = 0.54
  model.ball([0, 0, 0], [2 * width, 2 * height, 2 * length], orange)
  model.ball([0, -0.007, 0.34], [0.42, 0.47, 0.3], cheeks, [0.23, 0, 0])
  model.ball([0, 0.027, 0.407], [0.315, 0.35, 0.118], ginger, [0.24, 0, 0])
  model.ball([0, 0.09, 0.269], [0.452, 0.5, 0.38], orange, [0.31, 0, 0])

  const stripeAngles = [0, 0.48, 0.91, 1.24]
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      const points: Vec[] = stripeAngles.map((angle, j) => {
        const z = -0.39 + i * 0.17 + j * (i % 2 === 0 ? 0.028 : 0.022)
        const radius = Math.sqrt(1 - (z / length) ** 2)
        return [
          side * Math.sin(angle) * width * radius,
          Math.cos(angle) * height * radius + 0.002,
          z,
        ]
      })
      model.path(points, 0.037 - i * 0.002, stripes)
    }
  }
  return model.build(false)
}

function makeHead(palette: Palette) {
  const model = new Model(palette)
  model.ball([0, 0, 0], [0.59, 0.465, 0.463], orange)
  model.ball([0, -0.135, 0.165], [0.27, 0.155, 0.162], ginger)
  model.ball([0, -0.081, 0.255], [0.087, 0.054, 0.039], '#af6267')
  model.path(
    [
      [-0.07, -0.13, 0.249],
      [-0.037, -0.15, 0.256],
      [0, -0.118, 0.261],
      [0.037, -0.15, 0.256],
      [0.07, -0.13, 0.249],
    ],
    0.012,
    ink,
  )
  model.rod([0, -0.094, 0.264], [0, -0.122, 0.262], 0.012, ink)

  const ears: Group[] = []
  const eyes: Group[] = []
  for (const side of [-1, 1]) {
    model.ball([side * 0.198, -0.084, 0.126], [0.233, 0.183, 0.212], cheeks)
    model.ball([side * 0.112, -0.102, 0.19], [0.221, 0.146, 0.155], ginger)
    model.path(
      [
        [side * 0.033, 0.195, 0.105],
        [side * 0.061, 0.163, 0.155],
        [side * 0.088, 0.132, 0.173],
      ],
      0.026,
      stripes,
    )
    model.path(
      [
        [side * 0.101, 0.201, 0.079],
        [side * 0.128, 0.168, 0.13],
        [side * 0.143, 0.133, 0.159],
      ],
      0.021,
      stripes,
    )
    for (let i = 0; i < 2; i++) {
      model.rod(
        [side * 0.265, 0.023 - i * 0.034, 0.102],
        [side * 0.238, 0.007 - i * 0.032, 0.148],
        0.026,
        stripes,
        true,
      )
    }
    for (let i = 0; i < 3; i++) {
      model.rod(
        [side * 0.171, -0.1 - i * 0.016, 0.242],
        [side * 0.375, -0.064 - i * 0.055, 0.223],
        0.009,
        ginger,
      )
    }

    const eye = new Model(palette)
    eye.ball([0, 0, 0], [0.133, 0.111, 0.039], ink)
    eye.ball([0, 0, 0.017], [0.105, 0.087, 0.024], '#d8a553')
    eye.ball([0, 0.001, 0.028], [0.046, 0.079, 0.017], '#302531')
    eye.ball([-0.017, 0.02, 0.036], [0.026, 0.027, 0.013], '#ffbd57')
    const eyeGroup = eye.build(false)
    eyeGroup.position.set(side * 0.14, 0.045, 0.204)
    eyeGroup.rotation.set(0, side * 0.32, side * 0.15)
    eyes.push(eyeGroup)

    const ear = new Model(palette)
    ear.part('ear', [0, 0.052, 0], [0.211, 0.26, 0.43], orange)
    ear.part('ear', [0, 0.046, 0.07], [0.133, 0.172, 0.16], '#c97770')
    const earGroup = ear.build(false)
    earGroup.position.set(side * 0.197, 0.149, -0.024)
    earGroup.rotation.y = side * 0.12
    ears.push(earGroup)
  }
  const tongueModel = new Model(palette)
  tongueModel.ball([0, -0.148, 0.268], [0.062, 0.069, 0.038], '#db8588')
  const tongue = tongueModel.build(false)
  tongue.visible = false

  const head = model.build(false)
  head.add(...ears, ...eyes, tongue)
  return { head, eyes, ears, tongue }
}

function makeLeg(palette: Palette, front: boolean, side: number) {
  const upperModel = new Model(palette)
  upperModel.ball([0, -0.41, 0], front ? [0.179, 1.56, 0.22] : [0.273, 1.56, 0.318], copper)
  if (!front) upperModel.ball([side * 0.1, -0.38, -0.026], [0.082, 0.45, 0.078], stripes)

  const lowerModel = new Model(palette)
  lowerModel.ball([0, -0.36, 0], [0.142, 1.36, 0.164], orange)
  lowerModel.ball([0, -0.79, 0], [0.13, 0.8, 0.145], ginger)

  const pawModel = new Model(palette)
  pawModel.ball([0, 0, 0.018], [0.162, 0.1, 0.197], ginger)
  const paw = pawModel.build(false)
  const upper = upperModel.build(false)
  const lower = lowerModel.build(false)
  const root = new Group()
  root.add(upper, lower, paw)
  root.position.x = side * (front ? 0.177 : 0.191)
  return { root, upper, lower, paw, front, side }
}

function segment(group: Group, fromY: number, fromZ: number, toY: number, toZ: number) {
  const rise = fromY - toY
  const run = fromZ - toZ
  group.position.set(0, fromY, fromZ)
  group.rotation.x = Math.atan2(run, rise)
  group.scale.y = Math.hypot(rise, run)
}

function makeTail(palette: Palette) {
  const joints: Group[] = []
  const sizes = [0.141, 0.118, 0.098, 0.079]
  const length = 0.158
  sizes.forEach((size, i) => {
    const model = new Model(palette)
    model.ball([0, 0.07, 0], [size, 0.262, size], i === sizes.length - 1 ? stripes : copper)
    if (i < sizes.length - 1) {
      model.part('cyl', [0, 0.095, 0], [size, 0.037, size], stripes)
    }
    const joint = model.build(false)
    if (i > 0) {
      joints[i - 1].add(joint)
      joint.position.y = length
    }
    joints.push(joint)
  })
  return joints
}

export function makeTabby(palette: Palette) {
  const root = new Group()
  const body = makeBody(palette)
  const { head, ears, eyes, tongue } = makeHead(palette)
  const tail = makeTail(palette)
  const legs = [
    makeLeg(palette, true, -1),
    makeLeg(palette, true, 1),
    makeLeg(palette, false, -1),
    makeLeg(palette, false, 1),
  ]
  root.add(body, head, tail[0], ...legs.map((leg) => leg.root))

  function pose(
    time: number,
    stride: number,
    walking: number,
    sitting: number,
    action: TabbyAction = 'idle',
    progress = 0,
  ) {
    const groom = action === 'groom' ? Math.min(1, progress * 6, (1 - progress) * 6) : 0
    const licking = groom * (0.5 + 0.5 * Math.sin(progress * tau * 5))
    const stretch = action === 'stretch' ? Math.sin(Math.PI * progress) ** 2 : 0
    const pace = walking * (1 - sitting)
    const bob = Math.cos(stride * 2) * 0.021 * pace + Math.sin(time * 2.7) * 0.008
    body.position.set(0, 0.569 - sitting * 0.09 - stretch * 0.082 + bob, -0.105 - sitting * 0.075)
    body.rotation.set(-sitting * 0.49 + stretch * 0.38, 0, Math.sin(stride) * 0.04 * pace)
    body.scale.z = 1 - 0.09 * sitting + 0.08 * stretch
    head.position.set(
      -0.073 * groom,
      0.833 + bob + 0.022 * sitting - 0.208 * groom - 0.266 * stretch - 0.037 * licking,
      0.385 - 0.037 * sitting + 0.036 * stretch,
    )
    head.rotation.set(
      0.02 + 0.23 * groom + 0.16 * licking + 0.16 * stretch,
      0.25 * Math.sin(time * 0.85) * (1 - pace * 0.85) * (1 - groom) - 0.23 * groom,
      Math.sin(time * 1.15) * (1 - pace) * 0.047 - 0.16 * groom,
    )
    tongue.visible = licking > 0.71

    const blinkTime = (time + 1.4) % 4.3
    const blink = 1 - 0.96 * Math.max(0, 1 - Math.abs(blinkTime - 3.9) / 0.095)
    for (let i = 0; i < eyes.length; i++) {
      const side = i * 2 - 1
      const twitchTime = (time + (i + 1) * 1.27) % 5.9
      const twitch = Math.max(0, 1 - Math.abs(twitchTime - 4.8) / 0.16)
      eyes[i].scale.y = Math.min(blink, 1 - 0.53 * licking - 0.31 * stretch)
      ears[i].rotation.x = -0.08 + 0.4 * twitch + 0.15 * stretch
      ears[i].rotation.z = -side * (0.24 + 0.19 * twitch + 0.11 * groom)
    }

    for (const leg of legs) {
      const { front, side } = leg
      const offset = (front ? 0.26 : 0) + (side > 0 ? 0.5 : 0)
      const cycle = (stride / tau + offset) % 1
      const contact = 0.54
      const swing = Math.max(0, (cycle - contact) / (1 - contact))
      const sweep = cycle < contact ? 1 - 2 * cycle / contact : -Math.cos(swing * Math.PI)
      const reach = sweep * 0.243 * pace
      const rise = Math.sin(swing * Math.PI) * (front ? 0.12 : 0.098) * pace
      const lifted = front && side < 0 ? groom : 0
      const rub = front && side < 0 ? licking : 0
      const pawY = 0.05 + rise + 0.505 * lifted + 0.036 * rub
      const pawZ = front
        ? 0.291 + reach - 0.035 * sitting + 0.24 * stretch + 0.23 * lifted
        : -0.349 + reach + 0.156 * sitting - 0.076 * stretch
      const hipY = front
        ? 0.561 + bob + 0.04 * sitting - 0.218 * stretch
        : 0.529 + bob - 0.274 * sitting + 0.024 * stretch
      const hipZ = front
        ? 0.249 - 0.043 * sitting + 0.059 * stretch
        : -0.397 - 0.083 * sitting - 0.038 * stretch
      const kneeY = (hipY + pawY) * 0.5 - (front ? 0.041 + 0.237 * lifted : 0.013)
      const kneeZ = (hipZ + pawZ) * 0.5 + (front ? -0.034 + 0.124 * lifted : 0.098)

      segment(leg.upper, hipY, hipZ, kneeY, kneeZ)
      segment(leg.lower, kneeY, kneeZ, pawY, pawZ)
      leg.paw.position.set(0, pawY, pawZ)
      leg.paw.rotation.x = -1.03 * lifted + Math.sin(swing * tau) * 0.2 * pace
    }

    tail[0].position.set(0, 0.623 + bob - sitting * 0.272 + stretch * 0.042, -0.512 - sitting * 0.049)
    for (let i = 0; i < tail.length; i++) {
      const wave = Math.sin(time * 2.6 - i * 0.67 + stride * 0.16 * pace)
      tail[i].rotation.x = i === 0 ? -0.48 + 0.17 * sitting : 0.14 + 0.19 * i
      tail[i].rotation.z = wave * 0.16 + (i === 0 ? 0.44 * sitting : -0.14 * sitting)
    }
  }

  pose(0, 0, 0, 0)
  return { root, pose }
}
