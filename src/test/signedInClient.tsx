import type { ReactNode } from 'react'
import { SessionContext, type SessionContextValue } from '../auth/sessionStore'

const member = { id: 'me', name: 'Você', handle: 'voce' }

/** A session that is already signed in, so tests of protected pages render at once without a server call. */
const signedInValue: SessionContextValue = {
  status: 'signed-in',
  member,
  error: null,
  busy: false,
  signIn: async () => true,
  signUp: async () => true,
  signOut: async () => undefined,
}

/** Wraps children in a signed-in session. */
export function SignedIn({ children }: { children: ReactNode }) {
  return <SessionContext.Provider value={signedInValue}>{children}</SessionContext.Provider>
}
