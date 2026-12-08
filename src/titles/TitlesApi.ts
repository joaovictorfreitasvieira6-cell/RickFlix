import type { ExternalWorkResult } from '../domain/externalWork'
import type { WorkKind, WatchStatus } from '../domain/types'

export type BrowseList = 'trending' | 'popular' | 'top_rated'

export interface BrowsePage {
  results: ExternalWorkResult[]
  page: number
  totalPages: number
}

export interface ServerWork {
  id: string
  kind: WorkKind
  title: string
  year: number | null
  genres: string[]
  synopsis: string
  coverUrl: string
  source: 'tmdb' | 'rawg' | null
  externalId: string | null
}

export interface ServerReview {
  id: string
  workId: string
  memberId: string
  rating: number
  text: string
  updatedAt: string
}

export interface TitleDetails {
  title: ExternalWorkResult
  /** Null until someone of the group rates or lists it. */
  work: ServerWork | null
  reviews: Array<ServerReview & { memberName: string }>
  watchStatus: WatchStatus | null
}

export interface GroupCatalog {
  /** Newest first. */
  works: ServerWork[]
  /** Newest first. */
  reviews: ServerReview[]
  members: Array<{ id: string; name: string }>
}

/** The group server's routes for TMDB and RAWG titles. Writes resolve only after the server saved. */
export interface TitlesApi {
  /** With `genre` (a TMDB genre id or a RAWG category), only that category. */
  browse(kind: WorkKind, list: BrowseList, page: number, genre?: number | string): Promise<BrowsePage>
  title(kind: WorkKind, externalId: string): Promise<TitleDetails>
  saveReview(kind: WorkKind, externalId: string, rating: number, text: string): Promise<{ work: ServerWork }>
  saveWatch(kind: WorkKind, externalId: string, status: WatchStatus): Promise<{ work: ServerWork }>
  removeWatch(workId: string): Promise<void>
  /** Everything the group has rated or listed. */
  group(): Promise<GroupCatalog>
}

/** The message is in Portuguese and safe to show. */
export class TitlesError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'TitlesError'
    this.status = status
  }
}

const MESSAGES: Record<number, string> = {
  0: 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.',
  401: 'Sua sessão expirou. Entre de novo.',
  404: 'Título não encontrado.',
  429: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.',
}

const errorFor = (status: number) =>
  new TitlesError(MESSAGES[status] ?? `O servidor não respondeu como esperado (erro ${status}).`, status)

export type FetchLike = (input: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>

/** Browse lists are reused this long, so going back and forth does not hit the server's per-minute limit. */
const BROWSE_TTL_MS = 5 * 60 * 1000

export class HttpTitlesApi implements TitlesApi {
  private readonly lists = new Map<string, { until: number; page: Promise<BrowsePage> }>()
  private readonly baseUrl: string
  private readonly fetchImpl: FetchLike

  constructor(baseUrl: string, fetchImpl: FetchLike = (input, init) => fetch(input, init)) {
    this.baseUrl = baseUrl
    this.fetchImpl = fetchImpl
  }

  browse(kind: WorkKind, list: BrowseList, page: number, genre?: number | string) {
    const path = `/browse?kind=${kind}&list=${list}&page=${page}${genre === undefined ? '' : `&genre=${genre}`}`
    const cached = this.lists.get(path)
    if (cached && cached.until > Date.now()) return cached.page
    const entry = { until: Date.now() + BROWSE_TTL_MS, page: this.send<BrowsePage>('GET', path) }
    this.lists.set(path, entry)
    // A failure is not kept, so "Tentar de novo" really asks again.
    entry.page.catch(() => {
      if (this.lists.get(path) === entry) this.lists.delete(path)
    })
    return entry.page
  }

  title(kind: WorkKind, externalId: string) {
    return this.send<TitleDetails>('GET', titlePath(kind, externalId))
  }

  saveReview(kind: WorkKind, externalId: string, rating: number, text: string) {
    return this.send<{ work: ServerWork }>('PUT', `${titlePath(kind, externalId)}/review`, { rating, text })
  }

  saveWatch(kind: WorkKind, externalId: string, status: WatchStatus) {
    return this.send<{ work: ServerWork }>('PUT', `${titlePath(kind, externalId)}/watchlist`, { status })
  }

  async removeWatch(workId: string) {
    await this.send('DELETE', `/watchlist/${encodeURIComponent(workId)}`)
  }

  async group(): Promise<GroupCatalog> {
    const [{ reviews }, { works }, { members }] = await Promise.all([
      this.send<{ reviews: ServerReview[] }>('GET', '/reviews'),
      this.send<{ works: ServerWork[] }>('GET', '/works'),
      this.send<{ members: GroupCatalog['members'] }>('GET', '/members'),
    ])
    return { works, reviews, members }
  }

  private async send<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Awaited<ReturnType<FetchLike>>
    try {
      response = await this.fetchImpl(`${this.baseUrl}/api${path}`, {
        method,
        credentials: 'include',
        headers:
          body === undefined
            ? { Accept: 'application/json' }
            : { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw errorFor(0)
    }
    if (!response.ok) throw errorFor(response.status)
    if (response.status === 204) return undefined as T
    try {
      return (await response.json()) as T
    } catch {
      throw errorFor(response.status)
    }
  }
}

const titlePath = (kind: WorkKind, externalId: string) =>
  `${kind === 'game' ? '/rawg' : `/tmdb/${kind}`}/${encodeURIComponent(externalId)}`
