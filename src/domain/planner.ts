import { questions } from '../content/bank'
import type { Activity, Attempt, Concept, Mission, Question, State, Weakness } from './types'

const minutesByActivity: Record<Activity, number> = {
  practice: 12,
  repair: 15,
  retest: 8,
  retention: 8,
  investigate: 8,
}

const priorityScores: Record<Concept['priority'], number> = {
  critical: 36,
  high: 24,
  standard: 12,
  lower: 0,
}

const activityScores: Record<Activity, number> = {
  practice: 12,
  repair: 21,
  retest: 24,
  retention: 30,
  investigate: 9,
}

const reasons: Record<Activity, string> = {
  practice: 'An independent question will show what you can apply.',
  repair: 'Work through the idea behind your recent miss.',
  retest: 'Check that you can apply the idea to a different question.',
  retention: 'Your scheduled recall check is due.',
  investigate: 'A new question can show where the uncertainty comes from.',
}

const dayMilliseconds = 86_400_000

function daysBetween(first: string, second: string): number {
  return (Date.parse(second) - Date.parse(first)) / dayMilliseconds
}

function tracksRetention(concept: Concept): boolean {
  return concept.mastery === 'provisional mastery' || concept.mastery === 'delayed retention supported'
}

export function freshQuestion(state: State, conceptId: string, activity: Activity): Question | undefined {
  const attemptedIds = new Set(state.attempts.map((attempt) => attempt.questionId))
  return questions.find(
    (question) =>
      question.conceptId === conceptId && question.purpose === activity && !attemptedIds.has(question.id),
  )
}

function nextActivities(
  concept: Concept,
  weaknesses: Weakness[],
  latest: Attempt | undefined,
  daysOverdue: number,
): Activity[] {
  if (concept.needsRetest) return ['retest']
  const retentionDue = tracksRetention(concept) && daysOverdue >= 0
  if (
    latest &&
    !(latest.corrected ?? latest.correct) &&
    weaknesses.some((weakness) => weakness.status === 'repair')
  ) {
    const activities: Activity[] = ['repair', 'practice', 'investigate']
    if (retentionDue) activities.push('retention')
    if (!tracksRetention(concept)) activities.push('retest')
    return activities
  }
  if (retentionDue) return ['retention']
  if (tracksRetention(concept)) return []
  if (
    weaknesses.some((weakness) => weakness.status === 'investigate') ||
    concept.mastery === 'prior knowledge check'
  ) {
    return ['investigate', 'practice', 'retest']
  }
  return ['practice', 'retest', 'investigate']
}

function reasonFor(activity: Activity, concept: Concept, weaknesses: Weakness[]): string {
  if (activity !== 'practice') return reasons[activity]
  if (weaknesses.some((weakness) => weakness.diagnosis === 'misconception')) {
    return `A previous mistake makes this a good time to try ${concept.name} without hints.`
  }
  if (weaknesses.some((weakness) => weakness.diagnosis === 'execution error')) {
    return 'Try a fresh question to check your calculations.'
  }
  if (concept.mastery === 'unexplored') return 'Start with a question to see what you already know.'
  return reasons.practice
}

export function freshCount(state: State, conceptId: string, activity: Activity) {
  const used = new Set(state.attempts.map((a) => a.questionId))
  return questions.filter((q) => q.conceptId === conceptId && q.purpose === activity && !used.has(q.id))
    .length
}

export function canStart(state: State, concept: Concept, activity: Activity) {
  if (concept.needsRetest && activity !== 'retest') return false
  const retentionDue = !!concept.due && state.day >= concept.due
  if (tracksRetention(concept) && !retentionDue && !concept.needsRetest) return false
  if (activity === 'retention') {
    if (!tracksRetention(concept) || !retentionDue) return false
    const required = concept.mastery === 'provisional mastery' ? 2 : 1
    return freshCount(state, concept.id, activity) >= required
  }
  return freshCount(state, concept.id, 'retest') >= 2 && !!freshQuestion(state, concept.id, activity)
}

export function plan(state: State): Mission[] {
  if (state.minutes <= 0) return []
  const examDistance = state.examDay ? daysBetween(state.day, state.examDay) : Infinity
  const examUrgency = examDistance >= 0 && examDistance <= 7
  const scored: { mission: Mission; score: number }[] = []

  for (const concept of state.concepts) {
    const weaknesses = state.weaknesses.filter(
      (entry) => entry.conceptId === concept.id && entry.status !== 'resolved',
    )
    const latest = state.attempts.findLast(
      (attempt) => attempt.conceptId === concept.id && attempt.independent && attempt.day <= state.day,
    )
    const daysOverdue = concept.due ? daysBetween(concept.due, state.day) : -Infinity
    const activities = nextActivities(concept, weaknesses, latest, daysOverdue)
    const activity = activities.find((candidate) => canStart(state, concept, candidate))
    if (!activity) continue

    const usualMinutes = minutesByActivity[activity]
    const minutes = Math.min(state.minutes, usualMinutes)
    const priority = priorityScores[concept.priority]
    let score = priority + activityScores[activity] - activities.indexOf(activity) * 6
    if (minutes < usualMinutes) score -= (usualMinutes - minutes) * 6 + 4
    if (concept.mastery === 'targeted remediation') score += 6
    if (weaknesses.length) score += 2
    if (activity === 'retention') score += Math.min(21, daysOverdue * 3)
    if (activity === 'practice' && latest && daysBetween(latest.day, state.day) <= 2) {
      score += (latest.corrected ?? latest.correct) ? -10 : 3
    }
    if (state.energy === 'Tired') score += usualMinutes <= 8 ? 10 : -4
    if (state.energy === 'Energized' && usualMinutes > 8) score += 5
    if (examUrgency) score += priority / 3

    scored.push({
      mission: { conceptId: concept.id, activity, minutes, reason: reasonFor(activity, concept, weaknesses) },
      score,
    })
  }

  return scored
    .sort(
      (left, right) =>
        right.score - left.score || left.mission.conceptId.localeCompare(right.mission.conceptId, 'en'),
    )
    .map(({ mission }) => mission)
}
