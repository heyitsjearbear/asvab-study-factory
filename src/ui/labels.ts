import { Zap, Ruler, Waves, Cog, CircuitBoard, Percent, PieChart, Scale, Cable } from 'lucide-react'
import type { Activity, Concept, State } from '../domain/types'
export const subjects: Record<string, string> = {
  EI: 'Electronics Information',
  AR: 'Arithmetic Reasoning',
  MC: 'Mechanical Comprehension',
  GS: 'General Science',
  MK: 'Mathematics Knowledge',
}
const icons = [Zap, Cable, CircuitBoard, Percent, Ruler, Waves, Cog, PieChart, Scale]
export const conceptIcon = (state: State, concept: Concept) =>
  icons[state.concepts.indexOf(concept)] ?? CircuitBoard
export const activities: Record<Activity, string> = {
  practice: 'Targeted practice',
  investigate: 'Concept check',
  repair: 'Guided repair',
  retest: 'Independent retest',
  retention: 'Retention check',
}
export function queue(state: State) {
  const repairs = new Set(state.weaknesses.filter((w) => w.status === 'repair').map((w) => w.conceptId))
  return {
    repair: state.concepts.filter((c) => repairs.has(c.id) || c.mastery === 'targeted remediation').length,
    verify: state.concepts.filter((c) => c.needsRetest).length,
    due: state.concepts.filter((c) => c.due && c.due <= state.day).length,
  }
}
export function relativeDate(day: string, due: string) {
  const delta = Math.round((Date.parse(due) - Date.parse(day)) / 86400000)
  return delta < 0
    ? 'Overdue'
    : delta === 0
      ? 'Due today'
      : delta === 1
        ? 'In 1 day'
        : 'In ' + delta + ' days'
}
