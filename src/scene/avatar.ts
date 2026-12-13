import { Group, MathUtils, Vector3 } from 'three'
import { Model } from './models'
import type { Palette, Vec } from './models'
import type { RoomProps } from './props'

const upright = new Vector3(0, 1, 0)

function placeSegment(segment: Group, start: Vector3, end: Vector3, direction: Vector3) {
  direction.subVectors(end, start)
  const length = direction.length()
  segment.position.copy(start).addScaledVector(direction, 0.5)
  segment.scale.y = length
  segment.quaternion.setFromUnitVectors(upright, direction.multiplyScalar(1 / length))
}

function arm(palette: Palette, side: number, shirt: string, skin: string, highlight: string) {
  const sleeve = new Model(palette)
  sleeve.ball([side * 0.26, 0.228, 0.07], [0.265, 0.286, 0.27], shirt, [0.31, 0, side * 0.32])
  const upper = new Model(palette)
  upper.part('cup', [0, 0, 0], [0.17, 1, 0.17], skin)
  const lower = new Model(palette)
  lower.part('cup', [0, 0, 0], [0.146, 1, 0.146], highlight)
  const palm = new Model(palette)
  palm.ball([0, 0, 0.03], [0.167, 0.118, 0.2], highlight)
  for (let finger = 0; finger < 4; finger++) {
    palm.ball([finger * 0.03 - 0.045, -0.015, 0.115], [0.035, 0.061, 0.089], highlight)
  }
  const shoulder = new Vector3(side * 0.28, 0.19, 0.14)
  const elbow = new Vector3()
  const wrist = new Vector3()
  const direction = new Vector3()
  const upperArm = upper.build()
  const forearm = lower.build()
  const hand = palm.build()
  const root = new Group()
  root.add(sleeve.build(), upperArm, forearm, hand)

  return {
    root,
    pose(reach: number, tap: number, mouse: number, mouseDrift: number, stretch: number) {
      const movingToMouse = side === -1 ? mouse : 0
      elbow.set(
        side * (0.312 + stretch * 0.14) - movingToMouse * 0.084,
        0.066 + stretch * 0.21,
        0.373 + reach * 0.09 - movingToMouse * 0.113 - stretch * 0.08,
      )
      wrist.set(
        side * 0.217 - reach * (side === -1 ? 0.074 : 0.19) - movingToMouse * (0.27 + mouseDrift),
        0.215 + reach * 0.19 + tap + stretch * 0.39,
        0.548 + reach * (side === -1 ? 0.146 : 0.251) - movingToMouse * 0.37 - stretch * 0.18,
      )
      placeSegment(upperArm, shoulder, elbow, direction)
      placeSegment(forearm, elbow, wrist, direction)
      hand.position.copy(wrist)
      hand.rotation.set(-tap * 3 - stretch * 0.39, movingToMouse * -0.75 + side * stretch * 0.25, 0)
    },
  }
}

export function makeAvatar(palette: Palette, shirt: string) {
  const shirtColors: Record<string, string> = {
    Cream: '#f0c8a9',
    Violet: '#9b79a9',
    Sage: '#8ea580',
    Midnight: '#52657d',
    Amber: '#d59960',
    Rose: '#be7786',
    Teal: '#5f9a98',
    Blue: '#5986a7',
    Lavender: '#a98cbd',
    Black: '#4b4459',
    White: '#f4ddc3',
    Navy: '#54657d',
    Olive: '#7b8860',
  }
  const byName = Object.entries(shirtColors).find(([name]) =>
    shirt.toLowerCase().includes(name.toLowerCase()),
  )?.[1]
  const shirtColor = /^#[\da-f]{6}$/i.test(shirt) ? shirt : (byName ?? shirtColors.Cream)
  const skin = '#de9b73'
  const highlight = '#edb18a'
  const hair = '#523548'
  const locks = '#654050'
  const legs = new Model(palette)
  const torso = new Model(palette)
  const face = new Model(palette)
  const eye = new Model(palette)
  const root = new Group()
  const chest = new Group()
  chest.position.y = 1.02
  torso.ball([0, 0.11, 0.025], [0.63, 0.61, 0.46], shirtColor, [-0.06, 0, 0])
  torso.ball([0, 0.385, 0.045], [0.19, 0.23, 0.2], skin)
  face.at([0, -1.43, 0], [0, 0, 0], () => {
    face.ball([0, 1.761, 0.061], [0.66, 0.68, 0.6], skin)
    face.ball([0, 1.889, -0.055], [0.72, 0.528, 0.7], hair)
    face.ball([0, 1.74, -0.22], [0.61, 0.48, 0.27], hair)
    const spikes: [Vec, Vec, Vec][] = [
      [
        [-0.27, 1.98, 0.13],
        [0.28, 0.31, 0.37],
        [0.28, 0.13, 0.62],
      ],
      [
        [-0.19, 2.08, 0.032],
        [0.32, 0.22, 0.4],
        [0.42, 0, 0.5],
      ],
      [
        [-0.012, 2.12, -0.04],
        [0.29, 0.155, 0.41],
        [-0.3, 0, -0.35],
      ],
      [
        [0.189, 2.073, -0.11],
        [0.33, 0.19, 0.37],
        [-0.39, 0.6, -0.48],
      ],
      [
        [0.255, 1.97, 0.082],
        [0.21, 0.27, 0.35],
        [0.33, 0.22, -0.45],
      ],
      [
        [-0.139, 1.991, 0.244],
        [0.35, 0.17, 0.245],
        [0.3, 0.03, 0.47],
      ],
    ]
    spikes.forEach(([position, scale, rotation], index) =>
      face.ball(position, scale, index % 3 === 0 ? locks : hair, rotation),
    )
    face.ball([0, 1.711, 0.357], [0.125, 0.112, 0.16], highlight)
    face.soft([0, 1.584, 0.32], [0.092, 0.027, 0.022], '#9f5c65')
    face.part('hoop', [0, 1.86, -0.094], [0.859, 0.676, 0.45], '#827596')
    face.ball([0, 1.56, -0.16], [0.318, 0.195, 0.29], hair)
    for (const side of [-1, 1]) {
      face.ball([side * 0.314, 1.724, 0.013], [0.14, 0.22, 0.19], highlight)
      face.ball([side * 0.356, 1.752, -0.055], [0.146, 0.292, 0.27], '#574967', [0.1, 0.09, 0])
      face.ball([side * 0.423, 1.751, -0.055], [0.076, 0.214, 0.199], '#a58baa', [0.1, 0.09, 0])
      face.rod([side * 0.45, 1.751, -0.104], [side * 0.45, 1.751, -0.007], 0.025, '#e6b6ae')
      face.rod([side * 0.45, 1.797, -0.055], [side * 0.45, 1.708, -0.055], 0.025, '#e6b6ae')
    }
  })
  const head = face.build()
  head.position.y = 0.41
  eye.ball([0, 0, 0], [0.06, 0.084, 0.032], '#473142')
  const leftEye = eye.build()
  const rightEye = eye.build()
  leftEye.position.set(-0.121, 0.343, 0.322)
  rightEye.position.set(0.121, 0.343, 0.322)
  head.add(leftEye, rightEye)
  for (const side of [-1, 1]) {
    legs.ball([side * 0.159, 0.843, 0.222], [0.26, 0.25, 0.62], '#49415b', [-0.12, 0, 0])
    legs.ball([side * 0.165, 0.61, 0.448], [0.229, 0.5, 0.26], '#49415b', [-0.08, 0, 0])
    legs.soft([side * 0.17, 0.377, 0.552], [0.235, 0.14, 0.367], '#7f6a79')
    legs.soft([side * 0.17, 0.329, 0.554], [0.241, 0.056, 0.37], '#c9a49c')
  }
  const leftArm = arm(palette, -1, shirtColor, skin, highlight)
  const rightArm = arm(palette, 1, shirtColor, skin, highlight)
  chest.add(torso.build(), head, leftArm.root, rightArm.root)
  root.add(legs.build(), chest)

  let previousTime = 0
  let previousMood: RoomProps['mood'] | undefined
  let moodBegan = 0
  let reach = 0
  let activity = 0
  let mouse = 0
  let stretch = 0
  let lean = 0

  function pose(time: number, mood: RoomProps['mood'], reducedMotion: boolean) {
    const elapsed = Math.min(0.1, Math.max(0, time - previousTime))
    previousTime = time
    if (previousMood !== mood) {
      previousMood = mood
      moodBegan = time
    }

    const alert = mood === 'working' || mood === 'waiting'
    const typing = mood === 'working' ? 1 : mood === 'waiting' ? 0.45 : 0
    const settle = (time - moodBegan) % 17
    const stretchTarget =
      mood === 'resting' && settle > 1.1 && settle < 3.1 ? Math.sin(((settle - 1.1) * Math.PI) / 2) : 0
    const pointerPhase = time % 7.6
    const pointerTarget = alert && pointerPhase > 4.5 && pointerPhase < 6.4 ? 1 : 0
    const leanTarget = alert ? 0.12 : mood === 'resting' ? -0.13 : -0.025

    reach = reducedMotion ? 0 : MathUtils.damp(reach, alert ? 1 : 0, 5.5, elapsed)
    activity = reducedMotion ? 0 : MathUtils.damp(activity, typing, 7, elapsed)
    mouse = reducedMotion ? 0 : MathUtils.damp(mouse, pointerTarget, 6, elapsed)
    stretch = reducedMotion ? 0 : MathUtils.damp(stretch, stretchTarget, 6, elapsed)
    lean = reducedMotion ? 0 : MathUtils.damp(lean, leanTarget, 4.5, elapsed)

    const motionTime = reducedMotion ? 0 : time
    const breathing = Math.sin(motionTime * 2.05)
    const shift = Math.sin(motionTime * 0.87)
    chest.position.y = 1.02 + breathing * 0.008
    chest.rotation.set(lean - stretch * 0.14, shift * 0.027, shift * 0.019)
    head.rotation.set(reach * 0.12 - lean * 0.5 + breathing * 0.018, -shift * 0.047, shift * 0.022)
    const blinkCycle = (motionTime + 0.5 * Math.sin(motionTime * 0.38)) % 4.8
    const blink = Math.max(0, 1 - Math.abs(blinkCycle - 4.1) / 0.11)
    leftEye.scale.y = rightEye.scale.y = 1 - blink * 0.95

    const keystroke = Math.sin(motionTime * 17) * (0.7 + 0.3 * Math.sin(motionTime * 3.7))
    leftArm.pose(reach, keystroke * activity * (1 - mouse) * 0.023, mouse, shift * 0.028, stretch)
    rightArm.pose(reach, -keystroke * activity * 0.024, 0, 0, stretch * 0.86)
  }

  pose(0, 'idle', true)
  return { root, pose }
}
