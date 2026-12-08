import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AuthClient } from './AuthClient'
import type { AuthMember, LoginInput, RegisterInput } from './authTypes'
import { AuthError, SERVER_OFF_MESSAGE } from './authErrors'
import { SessionContext, type SessionContextValue, type SessionStatus } from './sessionStore'

interface SessionProviderProps {
  client: AuthClient
  children: ReactNode
}

/** Checks the session when the app opens, and runs sign-in, sign-up and sign-out through the auth client. */
export function SessionProvider({ client, children }: SessionProviderProps) {
  const [status, setStatus] = useState<SessionStatus>('checking')
  const [member, setMember] = useState<AuthMember | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    client
      .currentMember()
      .then((found) => {
        if (!active) return
        setMember(found)
        setStatus(found ? 'signed-in' : 'signed-out')
      })
      .catch((caught: unknown) => {
        if (!active) return
        setStatus(caught instanceof AuthError && caught.code === 'NETWORK' ? 'server-off' : 'signed-out')
        setError(caught instanceof Error ? caught.message : SERVER_OFF_MESSAGE)
      })
    return () => {
      active = false
    }
  }, [client])

  /** Runs one auth action. Returns true on success; on failure stores the message for the form. */
  const attempt = useCallback(async (action: () => Promise<AuthMember>): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      const signedIn = await action()
      setMember(signedIn)
      setStatus('signed-in')
      return true
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Não foi possível concluir. Tente de novo.'
      setError(message)
      if (caught instanceof AuthError && caught.code === 'NETWORK') setStatus('server-off')
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const signIn = useCallback((input: LoginInput) => attempt(() => client.login(input)), [attempt, client])
  const signUp = useCallback((input: RegisterInput) => attempt(() => client.register(input)), [attempt, client])

  const signOut = useCallback(async () => {
    setBusy(true)
    try {
      await client.logout()
    } catch {
      // Even if the server cannot be reached, the local view must show a signed-out state.
    } finally {
      setMember(null)
      setStatus('signed-out')
      setError(null)
      setBusy(false)
    }
  }, [client])

  const value = useMemo<SessionContextValue>(
    () => ({ status, member, error, busy, signIn, signUp, signOut }),
    [status, member, error, busy, signIn, signUp, signOut],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
