import { Group } from 'three'
import { Model } from './models'
import type { Palette } from './models'

const ink = '#382738'
const blush = '#d27e78'

type Job = 'builder' | 'inspector' | 'engineer' | 'archivist'

const workers = {
  builder: { fur: '#edc596', light: '#fff0d3', mark: '#d69459', uniform: '#486282', accent: '#ecab3d' },
  inspector: { fur: '#9990ad', light: '#d9c6cb', mark: '#726781', uniform: '#695c77', accent: '#abe2ee' },
  engineer: { fur: '#514655', light: '#f0d5bb', mark: '#3b303f', uniform: '#457393', accent: '#76b4db' },
  archivist: { fur: '#ebc69c', light: '#f5dcc1', mark: '#b87556', uniform: '#5a7862', accent: '#a5c382' },
} satisfies Record<Job, Record<string, string>>

export function makeWorker(palette: Palette, job: Job) {
  const { fur, light, mark, uniform, accent } = workers[job]
  const torso = new Model(palette)
  torso.ball([0, 0.27, -0.012], [0.54, 0.57, 0.47], uniform)
  torso.ball([0, 0.295, 0.188], [0.31, 0.34, 0.105], light)
  torso.ball([0, 0.26, 0.242], [0.135, 0.125, 0.029], accent)
  const tailModel = new Model(palette)
  tailModel.path(
    [
      [-0.17, 0.17, -0.13],
      [-0.3, 0.215, -0.24],
      [-0.42, 0.35, -0.235],
      [-0.46, 0.47, -0.175],
    ],
    0.102,
    fur,
  )
  tailModel.ball([-0.453, 0.485, -0.168], [0.12, 0.14, 0.11], mark)
  function armModel(side: number) {
    const arm = new Model(palette)
    arm.ball([side * 0.257, 0.322, 0.122], [0.2, 0.34, 0.2], fur, [0.6, 0, side * 0.46])
    arm.ball([side * 0.229, 0.265, 0.25], [0.147, 0.156, 0.17], light)
    return arm
  }
  function footModel(side: number) {
    const foot = new Model(palette)
    foot.ball([side * 0.17, 0.094, 0.14], [0.235, 0.163, 0.29], fur)
    foot.ball([side * 0.17, 0.097, 0.233], [0.19, 0.123, 0.13], light)
    return foot
  }
  const leftArmModel = armModel(-1)
  const rightArmModel = armModel(1)
  const model = new Model(palette)
  const eyesModel = new Model(palette)
  const helmetModel = new Model(palette)
  for (const side of [-1, 1]) {
    model.part('ear', [side * 0.246, 0.934, -0.034], [0.26, 0.31, 0.57], fur, [0, side * 0.12, -side * 0.29])
    model.part('ear', [side * 0.247, 0.934, 0.075], [0.159, 0.208, 0.24], blush, [
      0,
      side * 0.12,
      -side * 0.29,
    ])
  }
  model.ball([0, 0.653, 0], [0.752, 0.636, 0.58], fur)
  if (job === 'archivist') {
    model.ball([-0.225, 0.756, 0.16], [0.28, 0.31, 0.23], '#bf7957', [0, 0, 0.32])
    model.ball([0.24, 0.77, 0.137], [0.218, 0.292, 0.26], '#544658', [0, 0, -0.41])
  }
  if (job === 'engineer') {
    model.ball([0, 0.659, 0.253], [0.17, 0.31, 0.103], light)
  }
  for (const side of [-1, 1]) {
    model.ball([side * 0.207, 0.577, 0.199], [0.29, 0.23, 0.208], light)
    model.ball([side * 0.112, 0.615, 0.258], [0.237, 0.174, 0.119], light)
    model.ball([side * 0.235, 0.573, 0.278], [0.095, 0.038, 0.028], blush)
    model.ball([side * 0.142, 0.713, 0.256], [0.155, 0.187, 0.103], job === 'inspector' ? '#e6c9be' : mark)
    eyesModel.ball([side * 0.143, 0.707, 0.297], [0.119, 0.149, 0.06], '#392735')
    eyesModel.ball([side * 0.144 - 0.018, 0.739, 0.325], [0.04, 0.041, 0.02], '#fff0d7')
    for (let i = 0; i < 2; i++) {
      model.rod([side * 0.25, 0.574 - i * 0.022, 0.288], [side * 0.38, 0.59 - i * 0.047, 0.283], 0.012, mark)
    }
  }
  model.ball([0, 0.614, 0.321], [0.075, 0.05, 0.038], '#a75e66')
  model.path(
    [
      [-0.068, 0.573, 0.312],
      [-0.036, 0.554, 0.32],
      [0, 0.578, 0.328],
      [0.036, 0.554, 0.32],
      [0.069, 0.573, 0.312],
    ],
    0.012,
    ink,
  )
  if (job === 'builder' || job === 'engineer') {
    const hat = job === 'builder' ? '#f7cc77' : '#5d97c6'
    const cap = job === 'builder' ? helmetModel : model
    cap.ball([0, 0.913, 0.014], [0.64, 0.35, 0.59], hat, [-0.1, 0, 0])
    cap.ball([0, 0.869, 0.114], [0.777, 0.109, 0.64], hat, [0.08, 0, 0])
    if (job === 'builder') {
      cap.ball([0, 1.038, 0.01], [0.111, 0.12, 0.43], '#e6ae4d')
      cap.soft([0, 0.918, 0.295], [0.105, 0.09, 0.047], '#a48970')
      torso.soft([0.15, 0.24, 0.34], [0.29, 0.15, 0.14], '#435872', [0, 0, 0.17])
    } else {
      model.ball([0, 0.961, 0.286], [0.11, 0.109, 0.048], '#edc9a4')
      model.soft([0, 0.961, 0.313], [0.041, 0.046, 0.01], hat)
      rightArmModel.at([0.28, 0.32, 0.338], [0.03, -0.08, -0.26], () => {
        rightArmModel.rod([0, -0.11, 0], [0, 0.21, 0], 0.055, '#bfc4d2')
        rightArmModel.rod([0, 0.18, 0], [-0.073, 0.25, 0], 0.064, '#bfc4d2')
        rightArmModel.rod([0, 0.18, 0], [0.074, 0.25, 0], 0.064, '#bfc4d2')
        rightArmModel.rod([-0.074, 0.25, 0], [-0.074, 0.319, 0], 0.049, '#bfc4d2')
        rightArmModel.rod([0.074, 0.25, 0], [0.074, 0.319, 0], 0.049, '#bfc4d2')
      })
    }
  } else if (job === 'inspector') {
    for (const side of [-1, 1]) {
      model.part('hoop', [side * 0.141, 0.704, 0.334], [0.258, 0.26, 0.18], '#493546')
    }
    model.rod([-0.038, 0.706, 0.353], [0.038, 0.706, 0.353], 0.027, '#493546')
    rightArmModel.at([0.34, 0.33, 0.26], [0.12, 0.03, -0.29], () => {
      rightArmModel.rod([0, -0.066, 0], [0, 0.17, 0], 0.053, '#534052')
      rightArmModel.part('hoop', [0, 0.248, 0], [0.251, 0.251, 0.25], '#57445d')
      rightArmModel.ball([0, 0.248, -0.012], [0.174, 0.174, 0.017], '#83b4d0')
      rightArmModel.rod([-0.066, 0.252, 0.002], [0.012, 0.311, 0.002], 0.016, '#c2e7e4')
    })
  } else {
    model.ball([0.02, 0.945, -0.015], [0.57, 0.17, 0.49], '#628b66', [0.05, 0, -0.14])
    model.ball([0.054, 1.018, -0.025], [0.052, 0.044, 0.057], '#9fbc75')
    rightArmModel.at([0.14, 0.308, 0.319], [-0.26, 0.14, 0.16], () => {
      rightArmModel.soft([0, 0, 0], [0.265, 0.34, 0.052], '#635065')
      rightArmModel.soft([0, 0, 0.028], [0.205, 0.275, 0.029], '#e6c099')
      rightArmModel.soft([0, 0.132, 0.049], [0.09, 0.039, 0.014], '#92917b')
      for (let i = 0; i < 3; i++) {
        rightArmModel.box([0, 0.068 - i * 0.05, 0.048], [0.124, 0.013, 0.011], '#a18472')
      }
    })
  }
  function joint(part: Model, x: number, y: number, z: number) {
    const group = new Group()
    const mesh = part.build(false)
    mesh.position.set(-x, -y, -z)
    group.position.set(x, y, z)
    group.add(mesh)
    return group
  }

  const root = new Group()
  const body = torso.build(false)
  const head = joint(model, 0, 0.51, 0.015)
  const eyes = joint(eyesModel, 0, 0.707, 0.31)
  const helmet = job === 'builder' ? joint(helmetModel, 0, 0.86, 0) : undefined
  const tail = joint(tailModel, -0.17, 0.17, -0.13)
  const leftArm = joint(leftArmModel, -0.248, 0.398, 0.076)
  const rightArm = joint(rightArmModel, 0.248, 0.398, 0.076)
  const leftFoot = joint(footModel(-1), -0.17, 0.094, 0.14)
  const rightFoot = joint(footModel(1), 0.17, 0.094, 0.14)
  // Head accessories use the same original coordinates, offset to the neck pivot.
  head.children[0].add(eyes)
  if (helmet) head.children[0].add(helmet)
  body.add(tail, leftArm, rightArm, head)
  root.add(body, leftFoot, rightFoot)

  function placeFoot(foot: Group, phase: number, walking: number) {
    // Slide back at the same speed as the root advances while this foot is planted.
    const swing = Math.max(0, (phase - 0.5) * 2)
    const lift = Math.sin(swing * Math.PI)
    const travel = phase < 0.5 ? 0.155 - phase * 0.62 : -0.155 + 0.31 * swing * swing * (3 - 2 * swing)
    foot.position.y = 0.0815 + walking * 0.09 * lift
    foot.position.z = 0.14 + walking * travel
    foot.rotation.x = walking * lift * (1 - 2 * swing) * 0.32
  }

  function pose(time: number, stride: number, walking: number, working: number) {
    const cycle = stride / (2 * Math.PI)
    const phase = cycle - Math.floor(cycle)
    placeFoot(leftFoot, phase, walking)
    placeFoot(rightFoot, (phase + 0.5) % 1, walking)

    const idle = (1 - walking) * (1 - working)
    const work = (1 - walking) * working
    const swing = Math.sin(stride) * walking
    const step = Math.cos(stride * 2) * walking
    const nod = Math.max(0, Math.sin(time * 2.65))
    const blink = Math.max(0, 1 - Math.abs(time % 4.6 - 0.21) / 0.1)
    body.position.y = 0.023 + 0.025 * walking + 0.019 * step + 0.005 * Math.sin(time * 2.8)
    body.rotation.z = 0.08 * swing
    tail.rotation.set(0.1 * swing, 0.28 * Math.sin(time * 2) - 0.2 * swing, 0.12 * Math.sin(time * 1.4))
    eyes.scale.y = 1 - 0.94 * blink
    head.rotation.set(0.07 * step + 0.06 * work * nod, 0.12 * idle * Math.sin(time), -0.05 * swing)
    leftArm.rotation.set(0.55 * swing, 0, 0)
    rightArm.rotation.set(-0.46 * swing, 0, 0)

    switch (job) {
      case 'builder': {
        // Scout straightens his helmet between jobs and checks his pouch while working.
        const glance = Math.max(0, Math.sin(time * 1.1))
        const adjust = idle * glance ** 6
        const pat = work * nod
        rightArm.position.y = 0.398 + 0.12 * adjust
        rightArm.scale.z = 1 + 0.65 * adjust
        rightArm.rotation.x -= 1.55 * adjust
        rightArm.rotation.y -= 0.54 * pat + 0.12 * adjust
        rightArm.rotation.z -= 0.26 * pat
        leftArm.rotation.x -= 0.52 * work * nod
        head.rotation.x += 0.16 * pat
        head.rotation.y += 0.19 * idle * Math.sin(time * 0.8) + 0.13 * adjust
        head.rotation.z += 0.08 * idle * Math.sin(time * 1.1) - 0.09 * adjust
        if (helmet) {
          helmet.position.y = 0.86 + 0.023 * adjust
          helmet.rotation.z = 0.11 * adjust
        }
        break
      }
      case 'inspector': {
        // Raise the magnifier and lean in to look through it.
        const glance = Math.max(0, Math.sin(time * 1.24))
        const inspect = idle * glance * glance + work * (0.65 + 0.35 * nod)
        rightArm.rotation.x -= 0.82 * inspect
        rightArm.rotation.y -= 0.54 * inspect
        rightArm.rotation.z -= 0.37 * inspect
        head.rotation.x += 0.23 * inspect
        head.rotation.y += 0.22 * inspect
        head.rotation.z -= 0.16 * inspect
        break
      }
      case 'engineer': {
        // Turn the wrench in one paw with a short series of wrist movements.
        const glance = Math.max(0, Math.sin(time * 1.65))
        const adjust = idle * glance * glance + work * (0.58 + 0.42 * nod)
        rightArm.rotation.x -= 0.43 * adjust
        rightArm.rotation.y += (0.21 * Math.sin(time * 8.2) - 0.27) * adjust
        rightArm.rotation.z += 0.2 * Math.sin(time * 8.2) * adjust
        head.rotation.x += 0.19 * adjust
        head.rotation.y += 0.27 * adjust
        break
      }
      case 'archivist': {
        // Tilt the clipboard up and trace the rows with the free paw.
        const glance = Math.max(0, Math.sin(time * 1.42))
        const read = idle * glance * glance + work * (0.61 + 0.39 * nod)
        rightArm.rotation.x -= 0.48 * read
        rightArm.rotation.y -= 0.18 * read
        leftArm.rotation.x -= (0.68 + 0.1 * Math.sin(time * 6.7)) * read
        leftArm.rotation.y += 0.48 * read
        leftArm.rotation.z += 0.29 * read
        head.rotation.x += 0.34 * read
        head.rotation.z += 0.12 * read
        break
      }
    }
  }

  pose(0, 0, 0, 0)
  return { root, pose }
}

export function makeSleeper(palette: Palette) {
  const model = new Model(palette)
  const orange = '#d8854c'
  const stripes = '#a95c46'
  const cheeks = '#e49348'
  model.ball([0.22, 0.326, 0.05], [1.11, 0.626, 0.89], orange, [0, 0.29, 0.06])
  model.ball([0.448, 0.239, 0.183], [0.57, 0.39, 0.68], '#ca7749', [0, 0.12, -0.12])
  model.ball([-0.363, 0.304, 0.21], [0.65, 0.52, 0.61], orange, [0.12, -0.25, 0.08])
  model.ball([-0.32, 0.209, 0.444], [0.428, 0.276, 0.245], cheeks)
  model.ball([-0.172, 0.123, 0.488], [0.25, 0.148, 0.26], cheeks)
  model.ball([-0.48, 0.123, 0.475], [0.254, 0.143, 0.251], cheeks)
  model.ball([-0.321, 0.265, 0.552], [0.087, 0.057, 0.04], '#af6267')
  model.path(
    [
      [-0.43, 0.233, 0.542],
      [-0.387, 0.211, 0.563],
      [-0.345, 0.22, 0.566],
      [-0.32, 0.246, 0.573],
      [-0.291, 0.22, 0.566],
      [-0.245, 0.21, 0.554],
      [-0.207, 0.232, 0.541],
    ],
    0.017,
    '#825057',
  )
  for (const side of [-1, 1]) {
    model.part('ear', [-0.353 + side * 0.226, 0.55, 0.155], [0.238, 0.27, 0.58], orange, [
      -0.19,
      side * 0.28,
      -side * 0.39,
    ])
    model.part('ear', [-0.353 + side * 0.224, 0.543, 0.263], [0.141, 0.159, 0.3], '#c97770', [
      -0.17,
      side * 0.28,
      -side * 0.39,
    ])
    const eyeCenter = -0.329 + side * 0.147
    model.path(
      [
        [eyeCenter - 0.067, 0.325, 0.488],
        [eyeCenter - 0.039, 0.353, 0.504],
        [eyeCenter, 0.36, 0.518],
        [eyeCenter + 0.044, 0.35, 0.507],
        [eyeCenter + 0.067, 0.329, 0.489],
      ],
      0.022,
      '#63424a',
    )
    for (let i = 0; i < 3; i++) {
      model.rod(
        [-0.331 + side * 0.175, 0.237 - i * 0.021, 0.53],
        [-0.331 + side * 0.322, 0.276 - i * 0.055, 0.516],
        0.0085,
        '#b75529',
      )
    }
  }
  model.path(
    [
      [0.519, 0.23, -0.167],
      [0.673, 0.191, -0.097],
      [0.732, 0.15, 0.105],
      [0.694, 0.138, 0.296],
      [0.548, 0.13, 0.458],
      [0.389, 0.123, 0.531],
      [0.213, 0.125, 0.531],
    ],
    0.175,
    '#cc7949',
  )
  model.ball([0.195, 0.123, 0.53], [0.17, 0.17, 0.173], stripes)
  for (let i = 0; i < 6; i++) {
    const x = 0.013 + i * 0.125
    const rounded = Math.pow(Math.abs(x - 0.205), 1.7)
    model.path(
      [
        [x - 0.045, 0.638 - rounded, -0.017],
        [x - 0.067, 0.594 - rounded, 0.21],
        [x + 0.049, 0.51 - rounded, 0.333],
      ],
      0.043,
      stripes,
    )
  }
  for (let i = 0; i < 3; i++) {
    model.rod([-0.442 + i * 0.085, 0.545, 0.285], [-0.402 + i * 0.072, 0.516, 0.378], 0.033, stripes)
  }
  return model.build(false)
}
