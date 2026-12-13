import { describe, expect, it } from 'vitest'
import { initialState, lessons, questions } from '../src/content/bank'
import { canStart, freshQuestion, plan } from '../src/domain/planner'
import type { Attempt, Question } from '../src/domain/types'

function attempt(question: Question, correct: boolean): Attempt {
  return {
    id: `evidence-${question.id}`,
    sessionId: 'mock-session',
    conceptId: question.conceptId,
    questionId: question.id,
    activity: question.purpose,
    choice: correct ? question.answer : (question.answer + 1) % 4,
    correct,
    independent: question.purpose !== 'repair',
    day: '2099-01-10',
  }
}

describe('synthetic question bank', () => {
  it('has unique synthetic identities, prompts, and valid options', () => {
    expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length)
    expect(new Set(questions.map((question) => question.prompt)).size).toBe(questions.length)

    for (const question of questions) {
      expect(question.id).toMatch(/-MOCK-/)
      expect(question.choices).toHaveLength(4)
      expect(new Set(question.choices).size, question.id).toBe(4)
      expect(question.choices[question.answer]).toBeTruthy()
      expect(question.explanation).toBeTruthy()
    }
  })

  it('supplies fresh questions for each activity and a lesson for each concept', () => {
    for (const concept of initialState().concepts) {
      expect(lessons[concept.id]).toBeTruthy()
      const items = questions.filter((question) => question.conceptId === concept.id)
      for (const activity of ['practice', 'investigate', 'repair', 'retention']) {
        expect(items.filter((question) => question.purpose === activity).length).toBeGreaterThanOrEqual(2)
      }
      expect(items.filter((question) => question.purpose === 'retest').length).toBeGreaterThanOrEqual(6)
    }
  })

  it('keeps the opening practice and due check reproducible', () => {
    const state = initialState()
    const ohm = freshQuestion(state, 'EI-MOCK-001', 'practice')!
    const conversion = freshQuestion(state, 'AR-MOCK-002', 'retention')!
    expect(ohm.prompt).toContain('12 V')
    expect(ohm.prompt).toContain('4 Ω')
    expect(ohm.choices[ohm.answer]).toBe('3 A')
    expect(conversion.prompt).toContain('3 US liquid quarts')
    expect(conversion.choices[conversion.answer]).toBe('12 cups')
  })
})

describe('study planner', () => {
  it('ranks Ohm’s law first and returns one mission per concept', () => {
    const state = initialState()
    const missions = plan(state)
    expect(missions[0]).toMatchObject({ conceptId: 'EI-MOCK-001', activity: 'practice' })
    expect(new Set(missions.map((mission) => mission.conceptId)).size).toBe(missions.length)
    expect(plan({ ...state, concepts: [...state.concepts].reverse() })).toEqual(missions)
    expect(missions.find((mission) => mission.conceptId === 'EI-MOCK-003')?.activity).toBe('investigate')
  })

  it('uses a short window for the due conversion check', () => {
    const missions = plan({ ...initialState(), minutes: 10 })
    expect(missions[0]).toMatchObject({ conceptId: 'AR-MOCK-002', activity: 'retention' })
    expect(missions.every((mission) => mission.minutes <= 10)).toBe(true)
  })

  it('scales a mission to a one-minute window even if no usual estimate fits', () => {
    const state = initialState()
    state.concepts = state.concepts.filter((concept) => concept.id === 'EI-MOCK-001')
    expect(plan({ ...state, minutes: 1 })[0]).toMatchObject({
      conceptId: 'EI-MOCK-001',
      activity: 'practice',
      minutes: 1,
    })
  })

  it('makes a check available on its scheduled day', () => {
    const state = initialState()
    expect(plan(state).map((mission) => mission.conceptId)).not.toContain('MC-MOCK-001')
    expect(plan({ ...state, day: '2099-01-12' })).toContainEqual(
      expect.objectContaining({ conceptId: 'MC-MOCK-001', activity: 'retention' }),
    )
  })

  it('blocks early practice and recall for a concept tracking retention', () => {
    const state = initialState()
    const concept = state.concepts.find((candidate) => candidate.id === 'MC-MOCK-001')!
    for (const activity of ['practice', 'retention', 'retest', 'repair', 'investigate'] as const) {
      expect(canStart(state, concept, activity)).toBe(false)
    }
    expect(canStart(state, { ...concept, needsRetest: true }, 'retest')).toBe(true)
    expect(canStart({ ...state, day: concept.due! }, concept, 'retention')).toBe(true)
    expect(
      canStart({ ...state, day: concept.due! }, { ...concept, mastery: 'foundation' }, 'retention'),
    ).toBe(false)
  })

  it('weights energy and an approaching exam', () => {
    const state = { ...initialState(), energy: 'Tired' as const }
    expect(plan(state)[0]?.conceptId).toBe('AR-MOCK-002')
    expect(plan({ ...state, examDay: '2099-01-12' })[0]?.conceptId).toBe('EI-MOCK-001')
  })

  it('offers a lesson after a missed item and favors a pending independent retest', () => {
    const state = initialState()
    const first = freshQuestion(state, 'EI-MOCK-001', 'practice')!
    state.attempts.push(attempt(first, false))
    expect(plan(state)[0]).toMatchObject({ conceptId: 'EI-MOCK-001', activity: 'repair' })

    state.concepts.find((concept) => concept.id === 'EI-MOCK-001')!.needsRetest = true
    expect(plan(state)[0]).toMatchObject({ conceptId: 'EI-MOCK-001', activity: 'retest' })
    expect(freshQuestion(state, 'EI-MOCK-001', 'retest')?.id).not.toBe(first.id)
  })

  it('avoids repeating recent successful practice when an overdue check has higher value', () => {
    const state = { ...initialState(), day: '2099-01-12' }
    const first = freshQuestion(state, 'EI-MOCK-001', 'practice')!
    expect(plan(state)[0]?.conceptId).toBe('EI-MOCK-001')
    state.attempts.push(attempt(first, true))
    const orderedIds = plan(state).map((mission) => mission.conceptId)
    expect(orderedIds.indexOf('AR-MOCK-002')).toBeLessThan(orderedIds.indexOf('EI-MOCK-001'))
  })

  it('uses corrected evidence in either direction', () => {
    const state = initialState()
    const first = freshQuestion(state, 'EI-MOCK-001', 'practice')!
    const mission = () => plan(state).find((candidate) => candidate.conceptId === 'EI-MOCK-001')
    state.attempts = [{ ...attempt(first, true), corrected: false }]
    expect(mission()?.activity).toBe('repair')
    state.attempts = [{ ...attempt(first, false), corrected: true }]
    expect(mission()?.activity).toBe('practice')
  })

  it('keeps a fresh verification pair available after the repair paths run out', () => {
    const state = initialState()
    const concept = state.concepts.find((candidate) => candidate.id === 'EI-MOCK-001')!
    state.attempts = questions
      .filter(
        (question) =>
          question.conceptId === concept.id && ['repair', 'practice', 'investigate'].includes(question.purpose),
      )
      .map((question) => attempt(question, false))
    expect(plan(state).find((mission) => mission.conceptId === concept.id)?.activity).toBe('retest')
  })

  it('keeps an overdue recall check available after the repair paths run out', () => {
    const state = initialState()
    const concept = state.concepts.find((candidate) => candidate.id === 'AR-MOCK-002')!
    state.weaknesses.push({
      id: 'repair-conversions',
      conceptId: concept.id,
      diagnosis: 'execution error',
      status: 'repair',
    })
    state.attempts = questions
      .filter(
        (question) =>
          question.conceptId === concept.id && ['repair', 'practice', 'investigate'].includes(question.purpose),
      )
      .map((question) => attempt(question, false))
    expect(plan(state).find((mission) => mission.conceptId === concept.id)?.activity).toBe('retention')
  })

  it('requires a complete fresh pair for provisional recall and verification', () => {
    const state = { ...initialState(), day: '2099-01-12' }
    const concept = state.concepts.find((candidate) => candidate.id === 'MC-MOCK-001')!
    for (const activity of ['retention', 'retest'] as const) {
      const items = questions.filter(
        (question) => question.conceptId === concept.id && question.purpose === activity,
      )
      state.attempts.push(...items.slice(0, -2).map((question) => attempt(question, true)))
      expect(canStart(state, concept, activity)).toBe(true)
      state.attempts.push(attempt(items.at(-2)!, true))
      expect(freshQuestion(state, concept.id, activity)?.id).toBe(items.at(-1)?.id)
      expect(canStart(state, concept, activity)).toBe(false)
    }
  })

  it('uses the next unseen question and stops offering a check when fresh items run out', () => {
    const state = { ...initialState(), minutes: 10 }
    const first = freshQuestion(state, 'AR-MOCK-002', 'retention')!
    state.attempts.push(attempt(first, true))
    const second = freshQuestion(state, 'AR-MOCK-002', 'retention')!
    expect(second.id).not.toBe(first.id)
    state.attempts.push(
      ...questions
        .filter((q) => q.conceptId === first.conceptId && q.purpose === 'retention' && q.id !== first.id)
        .map((q) => attempt(q, true)),
    )
    expect(freshQuestion(state, 'AR-MOCK-002', 'retention')).toBeUndefined()
    expect(plan(state).find((mission) => mission.conceptId === 'AR-MOCK-002')).toBeUndefined()
  })
})
