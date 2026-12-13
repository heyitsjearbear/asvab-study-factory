import type { Diagnosis } from './types'

// Optional future boundary. A tutor has no access to storage or state transitions.
export interface TutorProvider {
  explain(input: {
    concept: string
    question: string
    response: string
    reasoning?: string
  }): Promise<{ explanation: string; suggestion?: Diagnosis }>
}
