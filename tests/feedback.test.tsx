import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { initialState } from '../src/content/bank'
import { transition } from '../src/domain/engine'
import { plan } from '../src/domain/planner'
import type { Action } from '../src/domain/types'
import Study from '../src/ui/Study'

function scenario(id: string, days = 0) {
  let state = initialState()
  const send = (action: Action) => {
    const updated = transition(state, action, String(state.events.length + 1))
    expect(updated).not.toBe(state)
    state = updated
  }
  if (days) send({ type: 'advance', days })
  send({ type: 'start', mission: plan(state).find((m) => m.conceptId === id)! })
  return {
    send,
    answer: (choice: number) => send({ type: 'answer', choice, questionId: state.session!.questionId }),
    render: () => renderToStaticMarkup(<Study state={state} send={send} />),
  }
}

test('A · first retest does not teach the second and both solutions survive review', () => {
  const s = scenario('EI-MOCK-001')
  s.answer(1) // 3 A
  s.send({ type: 'next' })
  s.answer(3) // 9 A
  expect(s.render()).not.toContain('Current is voltage divided by resistance')
  s.send({ type: 'next' })
  s.answer(0) // 6 Ω
  s.send({ type: 'end' })
  expect(s.render()).toContain('Approve')
  expect(s.render()).toContain('Current is voltage divided by resistance')
  expect(s.render()).toContain('Resistance is voltage divided by current')
})

test('B · uncertainty gets a new concept check, with no approval on a single pass', () => {
  const s = scenario('EI-MOCK-001')
  s.answer(0)
  s.send({ type: 'next' })
  s.send({ type: 'diagnose', diagnosis: 'uncertain' })
  expect(s.render()).toContain('Concept check')
  s.answer(1)
  s.send({ type: 'next' })
  expect(s.render()).toContain('Independent retest')
  expect(s.render()).not.toContain('Approve')
})

test('C · missed recall withholds the key until independent investigation is over', () => {
  const s = scenario('AR-MOCK-002')
  s.answer(1) // 8 cups
  expect(s.render()).toContain('Not quite')
  expect(s.render()).not.toContain('12 cups')
  s.send({ type: 'next' })
  s.send({ type: 'diagnose', diagnosis: 'misconception' })
  expect(s.render()).not.toContain('12 cups')
  s.answer(0)
  s.send({ type: 'next' })
  s.send({ type: 'diagnose', diagnosis: 'misconception' })
  expect(s.render()).toContain('12 cups')
  expect(s.render()).toContain('targeted remediation')
})

test('the first provisional recall solution is deferred, even when ending early', () => {
  const s = scenario('MC-MOCK-001', 2)
  s.answer(1)
  expect(s.render()).toContain('Correct!')
  expect(s.render()).not.toContain('The buoyant force equals')
  s.send({ type: 'end' })
  expect(s.render()).toContain('The buoyant force equals')
  expect(s.render()).toContain('Mastery unchanged')
})
