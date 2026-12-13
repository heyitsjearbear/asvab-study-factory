import { expect, test } from 'vitest'
import { Box3 } from 'three'
import { initialState, questions } from '../src/content/bank'
import { transition } from '../src/domain/engine'
import { plan } from '../src/domain/planner'
import { stages } from '../src/domain/types'
import { makeWorker } from '../src/scene/characters'
import { lineAngle, lineOrigin, lineWorkers, stationXs } from '../src/scene/factory'
import { Palette } from '../src/scene/models'
import { createCat, createCrew, lineScale, startsFactoryProcessing, walkY, walkZ } from '../src/scene/movement'

const dt = 1 / 60

test('only a new study action starts processing the learning cube', () => {
  let state = initialState()
  state = transition(state, { type: 'start', mission: plan(state)[0] }, 'start')
  const started = state.events.at(-1)!
  expect(startsFactoryProcessing('', started.id, started.action?.type)).toBe(true)
  expect(startsFactoryProcessing(started.id, started.id, started.action?.type)).toBe(false)

  state = transition(state, { type: 'pause' }, 'pause')
  const paused = state.events.at(-1)!
  expect(startsFactoryProcessing(started.id, paused.id, paused.action?.type)).toBe(false)
  state = transition(state, { type: 'resume' }, 'resume')
  const resumed = state.events.at(-1)!
  expect(startsFactoryProcessing(paused.id, resumed.id, resumed.action?.type)).toBe(false)

  const question = questions.find((item) => item.id === state.session?.questionId)!
  state = transition(state, { type: 'answer', questionId: question.id, choice: question.answer }, 'answer')
  const answered = state.events.at(-1)!
  expect(startsFactoryProcessing(resumed.id, answered.id, answered.action?.type)).toBe(true)
})

test('a tabby lap reaches the bed, rug and desk through a clear route', () => {
  const cat = createCat()
  const actions = new Set<string>()
  const heights = new Set<number>()
  let rearWalks = 0
  let jumpPeak = 0
  let closestLinePass = Infinity
  let stride = 0
  for (let frame = 0; frame < 60 / dt; frame++) {
    cat.step(dt)
    actions.add(cat.action)
    if (cat.action === 'jump') jumpPeak = Math.max(jumpPeak, cat.y)
    if (cat.action !== 'walk') continue
    expect(cat.stride).toBeGreaterThan(stride)
    stride = cat.stride
    heights.add(cat.y)
    if (cat.z < -1) rearWalks++

    // Project floor-level steps into the conveyor's coordinates.
    if (cat.y < walkY) {
      const x = cat.x - lineOrigin[0]
      const z = cat.z - lineOrigin[2]
      const localX = (Math.cos(lineAngle) * x - Math.sin(lineAngle) * z) / lineScale
      const localZ = Math.sin(lineAngle) * x + Math.cos(lineAngle) * z
      if (Math.abs(localX) < stationXs.at(-1)! + 0.62) {
        closestLinePass = Math.min(closestLinePass, Math.abs(localZ))
      }
    }
  }
  expect([...actions]).toEqual(expect.arrayContaining(['sleep', 'stretch', 'walk', 'jump', 'sit', 'groom', 'look']))
  expect(Math.min(...heights)).toBeLessThan(0.06)
  expect([...heights].some((height) => height > 0.075 && height < 0.12)).toBe(true)
  expect(Math.max(...heights)).toBeGreaterThan(0.9)
  expect(rearWalks).toBeGreaterThan(0)
  expect(jumpPeak).toBeGreaterThan(Math.max(...heights) + 0.2)
  expect(closestLinePass).toBeGreaterThan(0.54)
})

test('workers travel, keep their order and respond to study event stations', () => {
  let state = initialState()
  state = transition(state, { type: 'start', mission: plan(state)[0] }, 'start')
  const item = questions.find((question) => question.id === state.session?.questionId)!
  state = transition(state, { type: 'answer', questionId: item.id, choice: item.answer }, 'answer')
  state = transition(state, { type: 'next' }, 'next')
  const destinations = state.events.map((event) => stages.indexOf(event.stage))
  expect(destinations).toContain(stages.indexOf('Attempt'))
  expect(destinations).toContain(stages.indexOf('Retest'))

  const crew = createCrew()
  let smallestGap = Infinity
  let time = 0
  for (const destination of [...destinations, ...stages.map((_, index) => index)]) {
    for (let frame = 0; frame < 5 / dt; frame++) {
      time += dt
      crew.forEach((worker) => worker.step(dt, time, destination, 'working'))
      for (let index = 1; index < crew.length; index++) {
        smallestGap = Math.min(smallestGap, (crew[index].x - crew[index - 1].x) * lineScale)
      }
    }
    const working = crew.filter((worker) => worker.working > 0.9)
    expect(working).toHaveLength(1)
    expect(working[0].x).toBeCloseTo(stationXs[destination], 1)
  }
  expect(smallestGap).toBeGreaterThan(0.6)
  expect(crew.every((worker) => worker.stride > Math.PI * 2)).toBe(true)
  for (let frame = 0; frame < 1 / dt; frame++) {
    time += dt
    crew.forEach((worker) => worker.step(dt, time, 0, 'resting'))
  }
  expect(crew.every((worker) => worker.working < 0.02)).toBe(true)
})

test('workers have distinct idle gestures and alternate their planted walking paws', () => {
  const palette = new Palette()
  const gestures = new Set<string>()
  try {
    for (const { job } of lineWorkers) {
      const { root, pose } = makeWorker(palette, job)
      root.position.set(stationXs[0], walkY, walkZ)
      const [body, leftFoot, rightFoot] = root.children
      const [leftArm, rightArm, head] = body.children.slice(-3)
      pose(1.2, 0, 0, 0)
      gestures.add([leftArm.rotation.x, rightArm.rotation.x, head.rotation.y].join(','))
      pose(2, Math.PI / 2, 1, 0)
      expect(rightFoot.position.y - leftFoot.position.y).toBeGreaterThan(0.06)
      pose(2.25, Math.PI * 1.5, 1, 0)
      expect(leftFoot.position.y - rightFoot.position.y).toBeGreaterThan(0.06)
      root.updateMatrixWorld(true)
      expect(new Box3().setFromObject(rightFoot).min.y).toBeCloseTo(walkY, 2)
      expect(root.position.toArray()).toEqual([stationXs[0], walkY, walkZ])
    }
    expect(gestures.size).toBe(lineWorkers.length)
  } finally {
    palette.dispose()
  }
})
