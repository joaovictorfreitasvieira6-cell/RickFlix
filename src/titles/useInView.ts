import { useCallback, useState } from 'react'

/** How far below the screen something starts loading. */
const MARGIN = '200px 0px'

/**
 * True once the element given to the ref came near the screen, and stays true.
 * Without IntersectionObserver everything counts as visible.
 */
export function useInView(): [(element: Element | null) => (() => void) | undefined, boolean] {
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  const ref = useCallback(
    (element: Element | null) => {
      if (!element || seen) return undefined
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) setSeen(true)
        },
        { rootMargin: MARGIN },
      )
      observer.observe(element)
      return () => observer.disconnect()
    },
    [seen],
  )

  return [ref, seen]
}
