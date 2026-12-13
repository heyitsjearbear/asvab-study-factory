import type { TutorInput, TutorReply } from './domain/tutor.ts'

export type Model = { slug: string; name: string }
export type Account = { id: string; label: string; signedIn: boolean; plan: boolean }
export interface Status {
  accounts: Account[]
  active?: string
  pending: boolean
  notice?: string
  models: Model[]
  confirmed: boolean
  limited: boolean
}
export type Completion = {
  reply: TutorReply
  stats: { model: string; bytes: number; ms: number; firstMs: number; chunks: number; tokens?: number }
}
export interface TutorProvider {
  status(action?: string, id?: string): Promise<Status>
  ask(id: string, model: string, input: TutorInput, signal: AbortSignal,
    progress: (chunks: number) => void): Promise<Completion>
}
export const messages = {
  auth: 'Sign in again to check the connection and permissions.',
  expired: 'Sign-in expired. Start a fresh sign-in.',
  disabled: 'Plan access is off. Reconnect to review consent.',
  denied: 'Consent declined. Local study is still available.',
  invalid: 'Unexpected format or inconsistent data. No tutor suggestion was accepted.',
  vault: 'Secure local storage unavailable. Check access to the system keychain.',
  revocation: 'Signed out locally. Remote revocation unconfirmed. Disconnect in ChatGPT settings too.',
  limit: 'Usage limit reached. Check the app and plan limits before trying again.',
  model: 'Model or structured output unavailable. Refresh the list and choose another model.',
  restricted: 'This account, workspace or region cannot use this feature. Check permissions in ChatGPT.',
  unavailable: 'Tutor unavailable. Check the connection and try later. You can keep studying locally.',
  interrupted: 'The stream ended early. No tutor suggestion was accepted.',
  incomplete: 'The response was incomplete. Keep studying or try again later.',
  failed: 'The request failed. No tutor suggestion was accepted.',
  cancelled: 'Request cancelled. Your study record is unchanged.',
  busy: 'Another tutoring request is running. Finish or cancel it first.',
  confirm: 'Check your credit settings before asking the tutor.',
  local: 'Local study only. Run npm run tutor and use the window it opens to connect.',
}
export function safeCode(error: unknown): keyof typeof messages {
  const code = error instanceof Error ? error.message : ''
  return Object.hasOwn(messages, code) ? code as keyof typeof messages : 'unavailable'
}
