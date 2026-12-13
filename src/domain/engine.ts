import { questions } from '../content/bank'
import { canStart, freshCount, freshQuestion } from './planner'
import type {
  Action,
  Activity,
  Attempt,
  Concept,
  Diagnosis,
  Mastery,
  Proposal,
  Session,
  Stage,
  State,
  Weakness,
} from './types'

const activityStage: Record<Activity, Stage> = {
  practice: 'Attempt',
  repair: 'Repair',
  retest: 'Retest',
  retention: 'Retain',
  investigate: 'Diagnose',
}
const masteryOrder: Mastery[] = [
  'unexplored',
  'prior knowledge check',
  'foundation',
  'targeted remediation',
  'provisional mastery',
  'delayed retention supported',
]

type ActiveState = State & { session: Session }

export function effectiveCorrect(attempt: Attempt): boolean {
  return attempt.corrected ?? attempt.correct
}

export function currentAttempt(state: State): Attempt | undefined {
  const session = state.session
  return (
    session &&
    state.attempts.findLast(
      (attempt) => attempt.sessionId === session.id && attempt.questionId === session.questionId,
    )
  )
}

function record(
  state: State,
  id: string,
  type: string,
  stage: Stage,
  detail?: unknown,
  session = state.session,
): State {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id,
        type,
        stage,
        day: state.day,
        sessionId: session?.id,
        conceptId: session?.mission.conceptId,
        detail,
      },
    ],
  }
}

function shiftDay(day: string, days: number): string | undefined {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() > 9999) return undefined
  return date.toISOString().slice(0, 10)
}

function finish(state: ActiveState, id: string, stage: Stage, reason: string, context?: unknown): State {
  const phase = state.proposals.length ? 'checkpoint' : 'summary'
  return record(
    { ...state, session: { ...state.session, phase, paused: false } },
    id,
    phase === 'checkpoint' ? 'review.opened' : 'session.completed',
    stage,
    {
      reason,
      proposalIds: state.proposals.map((proposal) => proposal.id),
      context,
    },
  )
}

function ask(state: ActiveState, id: string, activity: Activity, type: string, detail?: unknown): State {
  const question = freshQuestion(state, state.session.mission.conceptId, activity)
  if (!question) return finish(state, id, activityStage[activity], 'fresh items exhausted', detail)

  return record(
    { ...state, session: { ...state.session, phase: 'question', questionId: question.id } },
    id,
    type,
    activityStage[activity],
    detail,
  )
}

function setWeakness(
  attempt: Attempt,
  diagnosis: Diagnosis,
  status: Weakness['status'],
  state: State,
): Weakness[] {
  const existing = state.weaknesses.find(
    (weakness) => weakness.conceptId === attempt.conceptId && weakness.diagnosis === diagnosis,
  )
  if (existing) {
    return state.weaknesses.map((weakness) => (weakness === existing ? { ...weakness, status } : weakness))
  }

  return [
    ...state.weaknesses,
    {
      id: `weakness:${attempt.id}`,
      conceptId: attempt.conceptId,
      diagnosis,
      status,
    },
  ]
}

function previousAttempt(state: State, attempt: Attempt): Attempt | undefined {
  return state.attempts
    .slice(0, state.attempts.indexOf(attempt))
    .findLast((candidate) => candidate.sessionId === attempt.sessionId)
}

function freshIndependentAttempt(state: State, attempt: Attempt): boolean {
  return (
    attempt.independent &&
    state.attempts.find((candidate) => candidate.questionId === attempt.questionId) === attempt
  )
}

function freshIndependentPair(state: State, first: Attempt, second: Attempt): boolean {
  return (
    first.conceptId === second.conceptId &&
    first.questionId !== second.questionId &&
    previousAttempt(state, second) === first &&
    freshIndependentAttempt(state, first) &&
    freshIndependentAttempt(state, second)
  )
}

function retentionFailureBefore(state: ActiveState, attempt: Attempt): Attempt | undefined {
  if (state.session.mission.activity !== 'retention' || attempt.activity !== 'investigate') return undefined
  const previous = previousAttempt(state, attempt)
  return previous?.activity === 'retention' &&
    freshIndependentPair(state, previous, attempt) &&
    !effectiveCorrect(previous) &&
    previous.diagnosis === 'misconception'
    ? previous
    : undefined
}

function proposalSupported(state: State, proposal: Proposal): boolean {
  const concept = state.concepts.find((candidate) => candidate.id === proposal.conceptId)
  if (!concept || concept.mastery !== proposal.from) return false
  if (proposal.evidenceIds.length !== 2) return false
  const [first, second] = proposal.evidenceIds.map((id) =>
    state.attempts.find((attempt) => attempt.id === id),
  )
  if (
    !first ||
    !second ||
    first.conceptId !== proposal.conceptId ||
    !freshIndependentPair(state, first, second)
  )
    return false

  if (proposal.to === 'provisional mastery') {
    return (
      masteryOrder.indexOf(proposal.from) < masteryOrder.indexOf(proposal.to) &&
      first.activity === 'retest' &&
      second.activity === 'retest' &&
      effectiveCorrect(first) &&
      effectiveCorrect(second)
    )
  }

  if (concept.needsRetest || !concept.due || first.day < concept.due || second.day < concept.due) return false

  if (proposal.to === 'delayed retention supported') {
    return (
      proposal.from === 'provisional mastery' &&
      first.activity === 'retention' &&
      second.activity === 'retention' &&
      effectiveCorrect(first) &&
      effectiveCorrect(second)
    )
  }

  return (
    proposal.from === 'delayed retention supported' &&
    proposal.to === 'targeted remediation' &&
    first.activity === 'retention' &&
    second.activity === 'investigate' &&
    !effectiveCorrect(first) &&
    !effectiveCorrect(second) &&
    first.diagnosis === 'misconception' &&
    second.diagnosis === 'misconception'
  )
}

function propose(
  state: ActiveState,
  id: string,
  stage: Stage,
  concept: Concept,
  to: Mastery,
  evidence: Attempt[],
  nextAction: string,
  due?: string,
  context?: unknown,
): State {
  const proposal = {
    id: `proposal:${id}`,
    conceptId: concept.id,
    from: concept.mastery,
    to,
    evidenceIds: evidence.map((attempt) => attempt.id),
    nextAction,
    due,
  }
  if (!proposalSupported(state, proposal)) return finish(state, id, stage, 'insufficient evidence', context)

  return finish(
    { ...state, proposals: [...state.proposals, proposal] },
    id,
    stage,
    'evidence ready for review',
    context,
  )
}

// Ending on feedback can resolve completed evidence without opening another question.
function next(state: ActiveState, id: string, endStage?: Stage): State {
  const { phase } = state.session
  if (phase === 'checkpoint' && !state.proposals.length) {
    return finish(state, id, state.events.at(-1)?.stage ?? 'Source', 'no pending review')
  }
  if (phase !== 'feedback') {
    if (endStage) return finish(state, id, endStage, 'ended early')
    return phase === 'lesson' ? ask(state, id, 'repair', 'repair.started') : state
  }

  const attempt = currentAttempt(state)
  const concept = state.concepts.find((candidate) => candidate.id === state.session.mission.conceptId)
  if (!attempt || !concept) return state
  if (!effectiveCorrect(attempt)) {
    if (endStage) return finish(state, id, endStage, 'ended early')
    return record(
      { ...state, session: { ...state.session, phase: 'diagnosis' } },
      id,
      'diagnosis.requested',
      'Diagnose',
      { attemptId: attempt.id },
    )
  }

  if (attempt.activity === 'retention') {
    if (concept.mastery === 'delayed retention supported') {
      const due = shiftDay(state.day, 7)
      if (!concept.due || attempt.day < concept.due || !due) {
        return finish(state, id, 'Retain', 'retention check completed before due day')
      }
      if (!freshIndependentAttempt(state, attempt)) {
        return finish(state, id, 'Retain', 'insufficient evidence')
      }
      const concepts = state.concepts.map((candidate) =>
        candidate === concept ? { ...candidate, due } : candidate,
      )
      return finish({ ...state, concepts }, id, 'Retain', 'retention rescheduled', { due })
    }
    const prior = previousAttempt(state, attempt)
    if (prior?.activity !== 'retention' || !effectiveCorrect(prior)) {
      if (endStage) return finish(state, id, endStage, 'ended early')
      return ask(state, id, 'retention', 'retention.confirmation')
    }
    return propose(
      state,
      id,
      'Retain',
      concept,
      'delayed retention supported',
      [prior, attempt],
      'Check recall again on the next due day.',
      shiftDay(state.day, 7),
    )
  }

  if (retentionFailureBefore(state, attempt)) {
    return finish(
      { ...state, weaknesses: setWeakness(attempt, 'misconception', 'monitor', state) },
      id,
      'Retain',
      'retention failure not confirmed',
    )
  }

  const hasFirstRetest = attempt.activity === 'retest' && freshIndependentAttempt(state, attempt)
  const previous = hasFirstRetest ? previousAttempt(state, attempt) : undefined
  if (
    previous?.activity === 'retest' &&
    effectiveCorrect(previous) &&
    freshIndependentPair(state, previous, attempt)
  ) {
    if (masteryOrder.indexOf(concept.mastery) >= masteryOrder.indexOf('provisional mastery')) {
      const concepts = state.concepts.map((candidate) =>
        candidate === concept
          ? { ...candidate, needsRetest: false, due: shiftDay(state.day, 3) }
          : candidate,
      )
      const weaknesses = state.weaknesses.map((w) =>
        w.conceptId === concept.id ? { ...w, status: 'resolved' as const } : w,
      )
      return finish({ ...state, concepts, weaknesses }, id, 'Retest', 'fresh verification complete')
    }
    return propose(
      state,
      id,
      'Retest',
      concept,
      'provisional mastery',
      [previous, attempt],
      'Check recall after a delay.',
      shiftDay(state.day, 3),
    )
  }

  if (endStage) return finish(state, id, endStage, 'ended early')
  if (!hasFirstRetest && freshCount(state, concept.id, 'retest') < 2) {
    return finish(state, id, 'Retest', 'fresh items exhausted')
  }
  return ask(state, id, 'retest', 'verification.started')
}

function diagnose(state: ActiveState, id: string, diagnosis: Diagnosis): State {
  const original = currentAttempt(state)
  const concept = state.concepts.find((candidate) => candidate.id === state.session.mission.conceptId)
  if (state.session.phase !== 'diagnosis' || !original || effectiveCorrect(original) || !concept) return state

  const attempt = { ...original, diagnosis }
  const retentionFailure = retentionFailureBefore(state, original)
  const needsUnhintedCheck = original.activity === 'retention' && diagnosis === 'misconception'
  const status = diagnosis === 'uncertain' || needsUnhintedCheck ? 'investigate' : 'repair'
  const diagnosed = {
    ...state,
    attempts: state.attempts.map((candidate) => (candidate.id === attempt.id ? attempt : candidate)),
    weaknesses: setWeakness(attempt, diagnosis, status, state),
  }
  const detail = { diagnosis, attemptId: attempt.id }

  if (
    diagnosis === 'misconception' &&
    retentionFailure &&
    concept.mastery === 'delayed retention supported'
  ) {
    return propose(
      diagnosed,
      id,
      'Retain',
      concept,
      'targeted remediation',
      [retentionFailure, attempt],
      'Complete guided repair and two fresh verification items.',
      undefined,
      detail,
    )
  }
  if (diagnosis === 'uncertain' || needsUnhintedCheck) {
    return ask(diagnosed, id, 'investigate', 'diagnosis.recorded', detail)
  }
  if (diagnosis === 'execution error') return ask(diagnosed, id, 'repair', 'diagnosis.recorded', detail)

  return record(
    { ...diagnosed, session: { ...state.session, phase: 'lesson' } },
    id,
    'diagnosis.recorded',
    'Repair',
    detail,
  )
}

function review(state: ActiveState, action: Extract<Action, { proposalId: string }>, id: string): State {
  if (state.session.phase !== 'checkpoint') return state
  const proposal = state.proposals.find((candidate) => candidate.id === action.proposalId)
  if (!proposal) return state

  let { attempts, concepts, weaknesses, proposals } = state
  let type: string
  if (action.type === 'correct') {
    if (!proposal.evidenceIds.includes(action.attemptId)) return state
    const attempt = attempts.find((candidate) => candidate.id === action.attemptId)
    if (!attempt) return state
    attempts = attempts.map((candidate) =>
      candidate === attempt ? { ...candidate, corrected: !effectiveCorrect(attempt) } : candidate,
    )
    const invalidated = proposals.filter(
      (candidate) =>
        candidate.evidenceIds.includes(attempt.id) && !proposalSupported({ ...state, attempts }, candidate),
    )
    proposals = proposals.filter((candidate) => !invalidated.includes(candidate))
    concepts = concepts.map((concept) =>
      invalidated.some((candidate) => candidate.conceptId === concept.id)
        ? { ...concept, needsRetest: true }
        : concept,
    )
    if (invalidated.some((candidate) => candidate.to === 'targeted remediation')) {
      weaknesses = setWeakness(attempt, 'misconception', 'monitor', state)
    }
    type = 'grade.corrected'
  } else {
    if (action.type === 'approve' && !proposalSupported(state, proposal)) return state

    proposals = proposals.filter((candidate) => candidate !== proposal)
    const approved = action.type === 'approve'
    concepts = concepts.map((concept) =>
      concept.id !== proposal.conceptId
        ? concept
        : approved
          ? { ...concept, mastery: proposal.to, due: proposal.due, needsRetest: false }
          : { ...concept, needsRetest: true },
    )

    if (approved && proposal.to !== 'targeted remediation') {
      weaknesses = weaknesses.map((weakness) =>
        weakness.conceptId === proposal.conceptId ? { ...weakness, status: 'resolved' } : weakness,
      )
    }
    type = approved ? 'mastery.approved' : 'mastery.rejected'
  }

  const phase = proposals.length ? 'checkpoint' : 'summary'
  return record(
    { ...state, attempts, concepts, weaknesses, proposals, session: { ...state.session, phase } },
    id,
    type,
    proposal.to === 'provisional mastery' ? 'Retest' : 'Retain',
    { proposal, attemptId: action.type === 'correct' ? action.attemptId : undefined },
  )
}

function apply(state: State, action: Action, id: string): State {
  const session = state.session
  const stage = state.events.at(-1)?.stage ?? 'Source'
  switch (action.type) {
    case 'start': {
      if (session && session.phase !== 'summary') return state
      const mission = { ...action.mission }
      const target = state.concepts.find((c) => c.id === mission.conceptId)
      if (!target || !canStart(state, target, mission.activity)) return state
      const question = freshQuestion(state, mission.conceptId, mission.activity)
      const guided =
        mission.activity === 'repair' &&
        state.weaknesses.some(
          (weakness) =>
            weakness.conceptId === mission.conceptId &&
            weakness.diagnosis === 'misconception' &&
            weakness.status === 'repair',
        )
      const nextSession: Session = {
        id: `session:${id}`,
        mission,
        phase: question ? (guided ? 'lesson' : 'question') : 'summary',
        questionId: question?.id ?? '',
        paused: false,
      }
      return record(
        { ...state, session: nextSession },
        id,
        'session.started',
        activityStage[mission.activity],
        { mission, questionId: question?.id, reason: question ? undefined : 'fresh items exhausted' },
      )
    }
    case 'preferences':
      if (
        !Number.isSafeInteger(action.minutes) ||
        action.minutes <= 0 ||
        !['Tired', 'Normal', 'Energized'].includes(action.energy)
      )
        return state
      return record(
        { ...state, minutes: action.minutes, energy: action.energy },
        id,
        'preferences.changed',
        stage,
      )
    case 'advance': {
      if (
        (session && session.phase !== 'summary') ||
        !Number.isSafeInteger(action.days) ||
        action.days <= 0
      ) {
        return state
      }
      const day = shiftDay(state.day, action.days)
      return day ? record({ ...state, day }, id, 'day.advanced', stage, { days: action.days }) : state
    }
    case 'home':
      if (!session) return state
      return record(
        { ...state, session: session.phase === 'summary' ? undefined : { ...session, paused: true } },
        id,
        'session.home',
        'Source',
        undefined,
        session,
      )
    case 'pause':
      if (!session || session.paused || session.phase === 'summary') return state
      return record({ ...state, session: { ...session, paused: true } }, id, 'session.paused', stage)
    case 'resume': {
      if (!session?.paused) return state
      const restoredStage = state.events.findLast(
        (event) => event.sessionId === session.id && event.stage !== 'Source',
      )?.stage
      return record(
        { ...state, session: { ...session, paused: false } },
        id,
        'session.resumed',
        restoredStage ?? stage,
      )
    }
    case 'end':
      return session && session.phase !== 'summary' && session.phase !== 'checkpoint'
        ? next({ ...state, session }, id, stage)
        : state
  }

  if (!session || session.paused) return state
  const active = { ...state, session }
  switch (action.type) {
    case 'answer': {
      if (session.phase !== 'question' || session.questionId !== action.questionId) return state
      const question = questions.find((candidate) => candidate.id === action.questionId)
      if (
        !question ||
        !Number.isInteger(action.choice) ||
        action.choice < 0 ||
        action.choice >= question.choices.length ||
        state.attempts.some((attempt) => attempt.questionId === question.id)
      )
        return state

      const correct = action.choice === question.answer
      const attempt: Attempt = {
        id: `attempt:${id}`,
        sessionId: session.id,
        conceptId: question.conceptId,
        questionId: question.id,
        activity: question.purpose,
        choice: action.choice,
        correct,
        independent: question.purpose !== 'repair',
        day: state.day,
      }
      const type =
        question.purpose === 'retention' && !correct ? 'retention.failed' : `${question.purpose}.graded`
      return record(
        { ...active, attempts: [...state.attempts, attempt], session: { ...session, phase: 'feedback' } },
        id,
        type,
        activityStage[question.purpose],
        { attemptId: attempt.id, correct },
      )
    }
    case 'next':
      return next(active, id)
    case 'diagnose':
      return diagnose(active, id, action.diagnosis)
    case 'approve':
    case 'reject':
    case 'correct':
      return review(active, action, id)
  }
}

export function transition(state: State, action: Action, id: string): State {
  if (!id || state.events.some((event) => event.id === id)) return state

  const result = apply(state, action, id)
  if (result.events === state.events) return state
  const event = result.events.at(-1)!
  const savedAction = action.type === 'start' ? { ...action, mission: { ...action.mission } } : { ...action }
  return { ...result, events: [...result.events.slice(0, -1), { ...event, action: savedAction }] }
}
