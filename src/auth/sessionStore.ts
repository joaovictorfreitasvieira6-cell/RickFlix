import { createContext } from 'react'
import type { AuthMember, LoginInput, RegisterInput } from './authTypes'

export type SessionStatus = 'checking' | 'signed-out' | 'signed-in' | 'server-off'

export interface SessionContextValue {
  status: SessionStatus
  member: AuthMember | null
  /** Set when the last sign-in, sign-up or check failed. Always in Portuguese. */
  error: string | null
  busy: boolean
  signIn: (input: LoginInput) => Promise<boolean>
  signUp: (input: RegisterInput) => Promise<boolean>
  signOut: () => Promise<void>
}

/** Session state for the UI. The password and the session token are never stored here or in the browser. */
export const SessionContext = createContext<SessionContextValue | null>(null)
