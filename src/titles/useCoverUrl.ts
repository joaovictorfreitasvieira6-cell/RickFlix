import { useContext, useEffect, useState } from 'react'
import type { Work, WorkKind } from '../domain/types'
import type { TitlesApi } from './TitlesApi'
import { titleRef } from './titlePaths'
import { TitlesContext } from './titlesStore'

/** One request per title and API for the whole page; a failure is forgotten so it can be tried again. */
const requests = new WeakMap<TitlesApi, Map<string, Promise<string>>>()

function fetchCover(api: TitlesApi, kind: WorkKind, externalId: string): Promise<string> {
  const cache = requests.get(api) ?? new Map<string, Promise<string>>()
  requests.set(api, cache)
  const key = `${kind}:${externalId}`
  let request = cache.get(key)
  if (!request) {
    request = api.title(kind, externalId).then((details) => details.title.coverUrl)
    cache.set(key, request)
    request.catch(() => cache.delete(key))
  }
  return request
}

/** The work's cover. Catalog titles saved without one ask the server for it. */
export function useCoverUrl(work: Work): string {
  const api = useContext(TitlesContext)
  const ref = titleRef(work)
  const kind = ref?.kind
  const externalId = ref?.externalId
  const missing = !work.coverUrl && !!ref
  const [found, setFound] = useState<{ key: string; url: string } | null>(null)

  useEffect(() => {
    if (!api || !missing || !kind || !externalId) return
    let current = true
    fetchCover(api, kind, externalId).then(
      (url) => current && setFound({ key: `${kind}:${externalId}`, url }),
      () => undefined,
    )
    return () => {
      current = false
    }
  }, [api, missing, kind, externalId])

  return work.coverUrl || (found && found.key === `${kind}:${externalId}` ? found.url : '')
}
