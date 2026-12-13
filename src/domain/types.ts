export const stages = ['Source', 'Attempt', 'Diagnose', 'Repair', 'Retest', 'Retain'] as const
export type Stage = (typeof stages)[number]
export type Energy = 'Tired' | 'Normal' | 'Energized'
export type Mastery =
  | 'unexplored'
  | 'prior knowledge check'
  | 'foundation'
  | 'targeted remediation'
  | 'provisional mastery'
  | 'delayed retention supported'
export type Diagnosis = 'misconception' | 'execution error' | 'uncertain'
export type Activity = 'practice' | 'repair' | 'retest' | 'retention' | 'investigate'
export interface Concept {
  id: string
  name: string
  subject: string
  priority: 'critical' | 'high' | 'standard' | 'lower'
  mastery: Mastery
  due?: string
  needsRetest?: boolean
}
export interface Weakness {
  id: string
  conceptId: string
  diagnosis: Diagnosis
  status: 'investigate' | 'monitor' | 'repair' | 'resolved'
}
export interface Question {
  id: string
  conceptId: string
  purpose: Activity
  prompt: string
  choices: string[]
  answer: number
  explanation: string
}
export interface Attempt {
  id: string
  sessionId: string
  conceptId: string
  questionId: string
  activity: Activity
  choice: number
  correct: boolean
  independent: boolean
  day: string
  diagnosis?: Diagnosis
  corrected?: boolean
}
export interface Proposal {
  id: string
  conceptId: string
  from: Mastery
  to: Mastery
  evidenceIds: string[]
  nextAction: string
  due?: string
}
export interface Mission {
  conceptId: string
  activity: Activity
  minutes: number
  reason: string
}
export interface Session {
  id: string
  mission: Mission
  phase: 'question' | 'feedback' | 'diagnosis' | 'lesson' | 'checkpoint' | 'summary'
  questionId: string
  paused: boolean
}
export interface StudyEvent {
  id: string
  type: string
  day: string
  stage: Stage
  sessionId?: string
  conceptId?: string
  detail?: unknown
  action?: Action
}
export interface State {
  day: string
  examDay?: string
  minutes: number
  energy: Energy
  concepts: Concept[]
  weaknesses: Weakness[]
  attempts: Attempt[]
  proposals: Proposal[]
  events: StudyEvent[]
  session?: Session
}
export type Action =
  | { type: 'start'; mission: Mission }
  | { type: 'answer'; questionId: string; choice: number }
  | { type: 'diagnose'; diagnosis: Diagnosis }
  | { type: 'next' | 'pause' | 'resume' | 'end' | 'home' }
  | { type: 'approve' | 'reject'; proposalId: string }
  | { type: 'correct'; proposalId: string; attemptId: string }
  | { type: 'preferences'; minutes: number; energy: Energy }
  | { type: 'advance'; days: number }
