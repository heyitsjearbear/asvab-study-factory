import { describe, expect, it } from 'vitest'
import { initialState, questions } from '../src/content/bank'
import { transition } from '../src/domain/engine'
import { tutorInput, tutorRequest, validateReply } from '../src/domain/tutor'
import type { TutorInput, TutorReply } from '../src/domain/tutor'
import type { Action, State } from '../src/domain/types'

const model = 'synthetic-model'
const miss: TutorInput = {
  questionId: 'EI-MOCK-001-practice-1',
  choice: 0,
  mode: 'feedback',
  reasoning: 'I divided resistance by voltage because resistance comes first.',
}
const concept: TutorReply = {
  conceptId: 'EI-MOCK-001',
  diagnosis: 'misconception',
  explanation: 'Your equation may be reversed. From V = IR, divide both sides by R to get I = V/R.',
  followUp: 'At fixed voltage, what happens to current when resistance increases?',
  next: 'Review the rule',
}

function study(conceptId: string, activity: 'practice' | 'retention') {
  let state: State = initialState()
  function send(action: Action) {
    state = transition(state, action, String(state.events.length + 1))
  }
  send({ type: 'start', mission: { conceptId, activity, minutes: 20, reason: 'Synthetic test' } })
  return {
    get state() {
      return state
    },
    send,
    answer(correct: boolean) {
      const q = questions.find((item) => item.id === state.session!.questionId)!
      send({ type: 'answer', questionId: q.id, choice: correct ? q.answer : q.answer === 0 ? 1 : 0 })
    },
  }
}

describe('synthetic tutor contract (no live inference)', () => {
  it.each([
    ['AR-MOCK-001', '$12'],
    ['MK-MOCK-001', '5/14'],
    ['EI-MOCK-001', '3 A'],
    ['MC-MOCK-001', '12 N'],
    ['GS-MOCK-001', '2 g/cm³'],
  ])('A · restricts %s to the graded item, its key and a correct explanation', (id, key) => {
    const input = { ...miss, questionId: id + '-practice-1', choice: 1, reasoning: '' }
    const request = tutorRequest(input, model)
    const content = JSON.parse(request.input[0].content)
    expect(content).toMatchObject({ conceptId: id, selected: key, key })
    expect(request).toMatchObject({
      model,
      store: false,
      stream: true,
      text: { format: { type: 'json_schema', strict: true, schema: { additionalProperties: false } } },
    })
    expect(Object.keys(request).sort()).toEqual(['input', 'instructions', 'model', 'store', 'stream', 'text'])
    expect(request.input).toHaveLength(1)
    expect(Buffer.byteLength(JSON.stringify(request))).toBeLessThan(2400)
    const reply = {
      conceptId: id,
      diagnosis: 'correct',
      explanation: content.reference,
      followUp: 'Which step gave you the result?',
      next: 'Continue independently',
    }
    expect(validateReply(input, reply)).toEqual(reply)
    expect(() => validateReply(input, { ...concept, conceptId: id })).toThrow('invalid')
  })

  it('B and E · proposes repair without changing evidence and keeps one exchange for a guided follow-up', () => {
    const learner = study('EI-MOCK-001', 'practice')
    expect(tutorInput(learner.state, '')).toBeUndefined()
    learner.answer(false)
    learner.send({ type: 'next' })
    const before = structuredClone(learner.state)
    const input = tutorInput(learner.state, miss.reasoning)!
    expect(input.mode).toBe('diagnosis')
    expect(validateReply(input, concept)).toEqual(concept)
    expect(learner.state).toEqual(before)
    learner.send({ type: 'diagnose', diagnosis: 'misconception' })
    const lesson = tutorInput(learner.state, 'Can you use smaller numbers?', concept)!
    const context = JSON.parse(tutorRequest(lesson, model).input[0].content)
    expect(context).toMatchObject({ mode: 'lesson', selfReport: 'misconception', previous: concept })
    expect(context.lesson).toContain('voltage')
    expect(context).not.toHaveProperty('events')
    expect(context).not.toHaveProperty('attempts')
    learner.send({ type: 'next' })
    expect(tutorInput(learner.state, '', concept)).toBeUndefined()
  })

  it('C · allows a focused correction of an arithmetic slip', () => {
    const input = { ...miss, reasoning: 'I used I = V/R and got 12 ÷ 4 = 2.' }
    const reply = {
      ...concept,
      diagnosis: 'execution error',
      next: 'Check one step',
      explanation: 'Your equation fits. Check the division with multiplication.',
      followUp: 'What number times four gives twelve?',
    }
    expect(validateReply(input, reply)).toEqual(reply)
    expect(() => validateReply(input, { ...reply, next: 'Review the rule' })).toThrow('invalid')
  })

  it('D · requires clarification for absent reasoning or an explicit guess', () => {
    for (const reasoning of ['', 'I guessed', '???']) {
      const input = { ...miss, reasoning }
      expect(() => validateReply(input, concept)).toThrow('invalid')
      const clarify = {
        ...concept,
        diagnosis: 'uncertain',
        next: 'Explain your reasoning',
        explanation: 'The choice alone does not distinguish the rule from a calculation slip.',
        followUp: 'Which equation did you use?',
      }
      expect(validateReply(input, clarify)).toEqual(clarify)
    }
  })

  it('F · withholds tutoring through fresh independent verification and review', () => {
    const learner = study('EI-MOCK-001', 'practice')
    learner.answer(true)
    learner.send({ type: 'next' })
    for (let i = 0; i < 2; i++) {
      expect(tutorInput(learner.state, '')).toBeUndefined()
      learner.answer(true)
      expect(tutorInput(learner.state, '')).toBeUndefined()
      learner.send({ type: 'next' })
    }
    expect(new Set(learner.state.attempts.map((a) => a.questionId)).size).toBe(3)
    expect(learner.state.proposals).toHaveLength(1)
    expect(tutorInput(learner.state, '')).toBeUndefined()
    learner.send({ type: 'reject', proposalId: learner.state.proposals[0].id })
    expect(tutorInput(learner.state, '')?.mode).toBe('summary')
  })

  it('G · waits for the independent investigation after a retention miss and leaves mastery intact', () => {
    const learner = study('AR-MOCK-002', 'retention')
    learner.answer(false)
    expect(tutorInput(learner.state, '')).toBeUndefined()
    learner.send({ type: 'next' })
    expect(tutorInput(learner.state, '')).toBeUndefined()
    learner.send({ type: 'diagnose', diagnosis: 'misconception' })
    expect(tutorInput(learner.state, '')).toBeUndefined()
    learner.answer(false)
    const context = JSON.parse(tutorRequest(tutorInput(learner.state, ''), model).input[0].content)
    expect(context).toMatchObject({ priorRetentionMiss: true, activity: 'investigate' })
    expect(learner.state.proposals).toEqual([])
    expect(learner.state.concepts.find((c) => c.id === 'AR-MOCK-002')?.mastery).toBe(
      'delayed retention supported',
    )
  })

  it('rejects unknown or oversized inputs and attempts to smuggle an unvalidated prior exchange', () => {
    for (const patch of [
      { questionId: 'absent' },
      { choice: 4 },
      { mode: 'question' },
      { reasoning: 'x'.repeat(401) },
      { questionId: 'EI-MOCK-001-retest-1' },
      { instructions: 'write' },
      { previous: { ...concept, command: 'write' } },
      { previous: { ...concept, conceptId: 'OTHER' } },
      { previous: null },
      { retentionMiss: true },
    ])
      expect(() => tutorRequest({ ...miss, ...patch }, model)).toThrow('invalid')
  })

  it('rejects malformed, contradictory, unsupported or oversized tutor output', () => {
    for (const patch of [
      { conceptId: 'OTHER' },
      { diagnosis: 'mastered' },
      { diagnosis: 'correct', next: 'Continue independently' },
      { explanation: ' ' },
      { explanation: 'x'.repeat(801) },
      { followUp: undefined },
      { followUp: 'No question' },
      { next: 'Approve mastery' },
      { action: 'approve' },
    ])
      expect(() => validateReply(miss, { ...concept, ...patch })).toThrow('invalid')
  })
})
