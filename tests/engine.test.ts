import { describe, expect, it } from 'vitest'
import { initialState, questions } from '../src/content/bank'
import { currentAttempt, effectiveCorrect, transition } from '../src/domain/engine'
import { plan } from '../src/domain/planner'
import type { Action, Activity, Mission } from '../src/domain/types'

const ohmsLaw = 'EI-MOCK-001'
const conversions = 'AR-MOCK-002'

function mission(conceptId: string, activity: Activity): Mission {
  return { conceptId, activity, minutes: 15, reason: 'Synthetic test mission' }
}

function study(initial = initialState(), actionPrefix = 'action') {
  let state = initial
  let sequence = state.events.length
  function send(action: Action) {
    state = transition(state, action, `${actionPrefix}-${++sequence}`)
    return state
  }
  return {
    get state() {
      return state
    },
    send,
    start(conceptId: string, activity: Activity) {
      send({ type: 'start', mission: mission(conceptId, activity) })
    },
    next() {
      send({ type: 'next' })
    },
    answer(correct: boolean) {
      const question = questions.find((candidate) => candidate.id === state.session?.questionId)!
      const choice = correct ? question.answer : (question.answer + 1) % question.choices.length
      send({ type: 'answer', questionId: question.id, choice })
      return currentAttempt(state)!
    },
    concept(conceptId: string) {
      return state.concepts.find((concept) => concept.id === conceptId)!
    },
  }
}

function completePractice(conceptId: string) {
  const learner = study(initialState(), conceptId)
  learner.start(conceptId, 'practice')
  for (let index = 0; index < 3; index += 1) {
    learner.answer(true)
    learner.next()
  }
  return learner
}

function confirmRetentionFailure() {
  const learner = study()
  learner.start(conversions, 'retention')
  const miss = learner.answer(false)
  learner.next()
  learner.send({ type: 'diagnose', diagnosis: 'misconception' })
  expect(learner.state.session?.phase).toBe('question')
  expect(learner.state.proposals).toEqual([])
  const confirmation = learner.answer(false)
  expect(confirmation).toMatchObject({ activity: 'investigate', independent: true })
  expect(confirmation.questionId).not.toBe(miss.questionId)
  learner.next()
  expect(learner.state.session?.phase).toBe('diagnosis')
  learner.send({ type: 'diagnose', diagnosis: 'misconception' })
  expect(learner.state.session?.phase).toBe('checkpoint')
  expect(learner.state.proposals[0]).toMatchObject({
    from: 'delayed retention supported',
    to: 'targeted remediation',
    evidenceIds: [miss.id, confirmation.id],
  })
  return learner
}

describe('learning transitions', () => {
  it('records a reported misconception and requires two fresh retests before review', () => {
    const learner = study()
    learner.start(ohmsLaw, 'practice')
    const original = learner.answer(false)
    learner.next()
    expect(learner.state.session?.phase).toBe('diagnosis')
    expect(currentAttempt(learner.state)?.diagnosis).toBeUndefined()

    learner.send({ type: 'diagnose', diagnosis: 'misconception' })
    expect(learner.state.session?.phase).toBe('lesson')
    expect(currentAttempt(learner.state)).toMatchObject({ correct: false, diagnosis: 'misconception' })
    expect(original.diagnosis).toBeUndefined()
    learner.next()
    expect(learner.answer(true)).toMatchObject({ activity: 'repair', independent: false })
    learner.next()
    const firstRetest = learner.answer(true)
    learner.next()
    expect(learner.state.proposals).toHaveLength(0)
    expect(learner.concept(ohmsLaw).mastery).toBe('targeted remediation')

    const secondRetest = learner.answer(true)
    learner.next()
    expect(secondRetest.questionId).not.toBe(firstRetest.questionId)
    expect(learner.state.session?.phase).toBe('checkpoint')
    const [proposal] = learner.state.proposals
    expect(proposal.evidenceIds).toEqual([firstRetest.id, secondRetest.id])
    expect(learner.concept(ohmsLaw).mastery).toBe('targeted remediation')

    learner.send({ type: 'approve', proposalId: proposal.id })
    expect(learner.concept(ohmsLaw)).toMatchObject({ mastery: 'provisional mastery', due: '2099-01-13' })
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.state.events.at(-1)).toMatchObject({ type: 'mastery.approved', stage: 'Retest' })
  })

  it('uses focused repair for execution errors and investigates uncertain diagnoses', () => {
    for (const [diagnosis, activity] of [
      ['execution error', 'repair'],
      ['uncertain', 'investigate'],
    ] as const) {
      const learner = study()
      learner.start(ohmsLaw, 'practice')
      learner.answer(false)
      learner.next()
      learner.send({ type: 'diagnose', diagnosis })
      expect(learner.state.session?.phase).toBe('question')
      expect(learner.answer(true)).toMatchObject({ activity, independent: activity === 'investigate' })
    }
  })

  it('starts fresh verification after diagnosing and repairing a retest miss', () => {
    const learner = study()
    learner.start(ohmsLaw, 'retest')
    const firstPass = learner.answer(true)
    learner.next()
    learner.answer(false)
    learner.next()
    expect(learner.state.session?.phase).toBe('diagnosis')
    learner.send({ type: 'diagnose', diagnosis: 'execution error' })
    learner.answer(true)
    learner.next()
    const newFirstPass = learner.answer(true)
    learner.next()
    expect(learner.state.proposals).toEqual([])
    const newSecondPass = learner.answer(true)
    learner.next()
    expect(learner.state.proposals[0]?.evidenceIds).toEqual([newFirstPass.id, newSecondPass.id])
    expect(learner.state.proposals[0]?.evidenceIds).not.toContain(firstPass.id)

    const proposal = { ...learner.state.proposals[0], evidenceIds: [firstPass.id, newSecondPass.id] }
    const restored = { ...learner.state, proposals: [proposal] }
    expect(transition(restored, { type: 'approve', proposalId: proposal.id }, 'approval')).toBe(restored)
  })

  it('keeps one failed due retention attempt and can finish before diagnosis', () => {
    const learner = study()
    learner.start(conversions, 'retention')
    const original = learner.answer(false)
    expect(learner.state.events.at(-1)).toMatchObject({ type: 'retention.failed', stage: 'Retain' })
    learner.next()
    learner.send({ type: 'end' })
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.state.proposals).toEqual([])
    expect(learner.state.attempts).toEqual([original])
    expect(learner.concept(conversions).mastery).toBe('delayed retention supported')
  })

  it('keeps strong mastery when an unhinted recall follow-up succeeds', () => {
    const learner = study()
    learner.start(conversions, 'retention')
    learner.answer(false)
    learner.next()
    learner.send({ type: 'diagnose', diagnosis: 'misconception' })
    expect(learner.answer(true)).toMatchObject({ activity: 'investigate', independent: true })
    learner.next()
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.state.proposals).toEqual([])
    expect(learner.concept(conversions).mastery).toBe('delayed retention supported')
  })

  it('applies a verified demotion only after approval and makes guided repair available', () => {
    const learner = confirmRetentionFailure()
    expect(learner.concept(conversions).mastery).toBe('delayed retention supported')
    learner.send({ type: 'approve', proposalId: learner.state.proposals[0].id })
    expect(learner.concept(conversions)).toMatchObject({
      mastery: 'targeted remediation',
      needsRetest: false,
    })
    expect(learner.state.attempts).toHaveLength(2)
    expect(plan(learner.state).find((candidate) => candidate.conceptId === conversions)?.activity).toBe(
      'repair',
    )
    learner.start(conversions, 'repair')
    expect(learner.state.session?.phase).toBe('lesson')
    learner.next()
    expect(learner.answer(true)).toMatchObject({ activity: 'repair', independent: false })
  })

  it('refuses to approve a retention demotion whose evidence predates the due day', () => {
    const learner = confirmRetentionFailure()
    const [proposal] = learner.state.proposals
    const restored = {
      ...learner.state,
      attempts: learner.state.attempts.map((attempt) => ({ ...attempt, day: '2099-01-09' })),
    }
    expect(transition(restored, { type: 'approve', proposalId: proposal.id }, 'approval')).toBe(restored)
  })

  it('re-evaluates proposals after correction while retaining the original attempt', () => {
    const learner = confirmRetentionFailure()
    const proposal = learner.state.proposals[0]
    const original = learner.state.attempts[0]
    learner.send({ type: 'correct', proposalId: proposal.id, attemptId: original.id })
    const corrected = learner.state.attempts[0]
    expect(corrected).toEqual({ ...original, corrected: true })
    expect(effectiveCorrect(corrected)).toBe(true)
    expect(effectiveCorrect(original)).toBe(false)
    expect(learner.state.proposals).toEqual([])
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.concept(conversions)).toMatchObject({
      mastery: 'delayed retention supported',
      needsRetest: true,
    })
  })

  it('can reject a demotion and clear the verification request with two fresh successes', () => {
    const learner = confirmRetentionFailure()
    learner.send({ type: 'reject', proposalId: learner.state.proposals[0].id })
    expect(learner.concept(conversions).needsRetest).toBe(true)
    learner.start(conversions, 'retest')
    expect(learner.answer(true).independent).toBe(true)
    learner.next()
    expect(learner.concept(conversions).needsRetest).toBe(true)
    const second = learner.answer(true)
    const restored = study({
      ...learner.state,
      attempts: learner.state.attempts.map((attempt) =>
        attempt === second ? { ...attempt, independent: false } : attempt,
      ),
    })
    restored.next()
    expect(restored.concept(conversions).needsRetest).toBe(true)
    learner.next()
    expect(learner.state.proposals).toEqual([])
    expect(learner.concept(conversions)).toMatchObject({
      mastery: 'delayed retention supported',
      needsRetest: false,
    })
  })

  it('reviews a completed verification pair when the learner ends on its second result', () => {
    const learner = study()
    learner.start(ohmsLaw, 'retest')
    const first = learner.answer(true)
    learner.next()
    const second = learner.answer(true)
    learner.send({ type: 'end' })
    expect(learner.state.session?.phase).toBe('checkpoint')
    expect(learner.state.proposals[0]?.evidenceIds).toEqual([first.id, second.id])
    expect(learner.concept(ohmsLaw).mastery).toBe('targeted remediation')
  })

  it('reviews a completed due recall pair when the learner ends on its second result', () => {
    const learner = study()
    const buoyancy = 'MC-MOCK-001'
    learner.send({ type: 'advance', days: 2 })
    learner.start(buoyancy, 'retention')
    const first = learner.answer(true)
    learner.next()
    const second = learner.answer(true)
    learner.send({ type: 'end' })
    expect(learner.state.session?.phase).toBe('checkpoint')
    expect(learner.state.proposals[0]).toMatchObject({
      to: 'delayed retention supported',
      evidenceIds: [first.id, second.id],
    })
    expect(learner.concept(buoyancy).mastery).toBe('provisional mastery')
  })

  it('keeps the synthetic day fixed during active and paused study', () => {
    const learner = study()
    learner.start(ohmsLaw, 'practice')
    const active = learner.state
    expect(learner.send({ type: 'advance', days: 1 })).toBe(active)
    learner.send({ type: 'pause' })
    const paused = learner.state
    expect(learner.send({ type: 'advance', days: 1 })).toBe(paused)
    learner.send({ type: 'resume' })
    learner.send({ type: 'end' })
    learner.send({ type: 'home' })
    learner.send({ type: 'advance', days: 1 })
    expect(learner.state.day).toBe('2099-01-11')
  })

  it('reschedules successful due retention and requires due retention for promotion', () => {
    const learner = study()
    learner.start(conversions, 'retention')
    learner.answer(true)
    learner.send({ type: 'end' })
    expect(learner.state.proposals).toEqual([])
    expect(learner.concept(conversions)).toMatchObject({
      mastery: 'delayed retention supported',
      due: '2099-01-17',
    })

    const buoyancy = 'MC-MOCK-001'
    const early = learner.state
    learner.start(buoyancy, 'retention')
    expect(learner.state).toBe(early)
    expect(learner.state.proposals).toEqual([])
    expect(learner.concept(buoyancy).mastery).toBe('provisional mastery')
    learner.send({ type: 'advance', days: 2 })
    learner.start(buoyancy, 'retention')
    learner.answer(true)
    learner.next()
    expect(learner.state.proposals).toEqual([])
    expect(learner.state.session?.phase).toBe('question')
    learner.answer(true)
    learner.next()
    expect(learner.state.proposals[0]?.to).toBe('delayed retention supported')
    learner.send({ type: 'reject', proposalId: learner.state.proposals[0].id })
    const rejected = learner.state
    learner.start(buoyancy, 'retention')
    expect(learner.state).toBe(rejected)
    learner.start(buoyancy, 'retest')
    for (let n = 0; n < 2; n++) {
      learner.answer(true)
      learner.next()
    }
    expect(learner.concept(buoyancy).due).toBe('2099-01-15')
  })

  it('preserves other pending reviews and requires an active checkpoint for review actions', () => {
    const first = completePractice(ohmsLaw)
    const second = completePractice('EI-MOCK-002')
    const [firstProposal] = first.state.proposals
    const [secondProposal] = second.state.proposals
    const learner = study({
      ...first.state,
      attempts: [...first.state.attempts, ...second.state.attempts],
      proposals: [firstProposal, secondProposal],
    })
    learner.send({ type: 'approve', proposalId: firstProposal.id })
    expect(learner.state.session?.phase).toBe('checkpoint')
    expect(learner.state.proposals).toEqual([secondProposal])
    learner.send({ type: 'pause' })
    learner.send({ type: 'approve', proposalId: secondProposal.id })
    expect(learner.state.proposals).toEqual([secondProposal])
    learner.send({ type: 'resume' })
    learner.send({ type: 'approve', proposalId: secondProposal.id })
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.concept(secondProposal.conceptId).mastery).toBe('provisional mastery')
  })

  it('grades once, carries pause and home state, and can replay accepted actions', () => {
    const learner = study()
    learner.start(ohmsLaw, 'practice')
    const startingQuestion = learner.state.session?.questionId
    learner.send({ type: 'home' })
    expect(learner.state.session).toMatchObject({
      paused: true,
      phase: 'question',
      questionId: startingQuestion,
    })
    learner.send({ type: 'preferences', minutes: 10, energy: 'Tired' })
    learner.send({ type: 'resume' })
    expect(learner.state.events.at(-1)?.stage).toBe('Attempt')
    learner.answer(true)

    const snapshot = learner.state
    const gradingEvent = snapshot.events.at(-1)!
    expect(transition(snapshot, gradingEvent.action!, gradingEvent.id)).toBe(snapshot)
    expect(transition(snapshot, { type: 'advance', days: 1 }, gradingEvent.id)).toBe(snapshot)
    expect(transition(snapshot, gradingEvent.action!, 'new-id')).toBe(snapshot)
    const rebuilt = snapshot.events.reduce(
      (state, event) => transition(state, event.action!, event.id),
      initialState(),
    )
    expect(rebuilt).toEqual(snapshot)
  })

  it('ends safely when the fixture contains no fresh questions for a requested activity', () => {
    const learner = study()
    const live = questions.filter(
      (question) => question.conceptId === ohmsLaw && question.purpose === 'practice',
    )
    for (const _question of live) {
      learner.start(ohmsLaw, 'practice')
      learner.answer(true)
      learner.send({ type: 'end' })
    }
    const previous = learner.state
    learner.start(ohmsLaw, 'practice')
    expect(learner.state).toBe(previous)
    expect(learner.state.proposals).toEqual([])
    expect(learner.state.attempts).toHaveLength(live.length)
  })

  it('keeps a lone remaining retest available when repair requires a fresh pair', () => {
    const learner = study()
    const available = questions.filter(
      (question) => question.conceptId === ohmsLaw && question.purpose === 'retest',
    )
    for (const _question of available.slice(2)) {
      learner.start(ohmsLaw, 'retest')
      learner.answer(true)
      learner.send({ type: 'end' })
    }
    learner.start(ohmsLaw, 'retest')
    learner.answer(false)
    learner.next()
    learner.send({ type: 'diagnose', diagnosis: 'execution error' })
    learner.answer(true)
    learner.next()
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.state.events.at(-1)?.detail).toMatchObject({ reason: 'fresh items exhausted' })
    expect(learner.state.attempts.some((attempt) => attempt.questionId === available.at(-1)?.id)).toBe(false)
    expect(learner.state.proposals).toEqual([])
  })

  it('keeps a diagnosed retention miss when the investigation bank is exhausted', () => {
    const learner = study()
    const available = questions.filter(
      (question) => question.conceptId === conversions && question.purpose === 'investigate',
    )
    for (const _question of available) {
      learner.start(conversions, 'retention')
      learner.answer(false)
      learner.next()
      learner.send({ type: 'diagnose', diagnosis: 'misconception' })
      learner.answer(true)
      learner.next()
    }
    learner.start(conversions, 'retention')
    const miss = learner.answer(false)
    learner.next()
    learner.send({ type: 'diagnose', diagnosis: 'misconception' })
    expect(learner.state.session?.phase).toBe('summary')
    expect(learner.state.events.at(-1)?.detail).toMatchObject({ reason: 'fresh items exhausted' })
    expect(learner.state.attempts.at(-1)).toMatchObject({ ...miss, diagnosis: 'misconception' })
    expect(learner.state.proposals).toEqual([])
    expect(learner.concept(conversions).mastery).toBe('delayed retention supported')
  })
})
