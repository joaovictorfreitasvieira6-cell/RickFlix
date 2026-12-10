import { useCallback, useEffect, useState } from 'react'

export interface Loaded<T> {
  data: T | null
  error: string | null
  loading: boolean
  /** Loads again, keeping the current data on screen meanwhile. */
  reload: () => void
}

/**
 * Runs `load` on mount and on reload. To load something else, remount with a `key`:
 * that way an old answer can never show under a new title.
 */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  })
  const [loader] = useState(() => load)

  useEffect(() => {
    let current = true
    loader().then(
      (data) => current && setState({ data, error: null, loading: false }),
      (caught: unknown) =>
        current && setState((previous) => ({ ...previous, error: messageOf(caught), loading: false })),
    )
    return () => {
      current = false
    }
  }, [loader, attempt])

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, error: null, loading: true }))
    setAttempt((value) => value + 1)
  }, [])

  return { ...state, reload }
}

export const messageOf = (caught: unknown) => (caught instanceof Error ? caught.message : 'Algo deu errado.')
