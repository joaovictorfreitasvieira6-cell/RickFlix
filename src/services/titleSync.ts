import type { WatchStatus, Work } from '../domain/types'
import type { TitlesApi, ServerWork } from '../titles/TitlesApi'
import { TitlesError } from '../titles/TitlesApi'
import type { TitleRef } from '../titles/titlePaths'
import type { CatalogRepository, MirrorChange } from './repository'

/**
 * The single place where TMDB ratings and list entries are written: the server first, then a copy in
 * this browser so that Painel, Perfil and Minha Dimensão (which still read localStorage) show them.
 * When the server fails, nothing is copied and the error reaches the caller.
 *
 * TEMPORARY: remove the copy once the catalog and reviews are read from the server (future migration
 * of the local catalog to the server).
 */
export class TitleSync {
  private readonly api: TitlesApi
  private readonly repository: CatalogRepository
  private readonly memberId: string

  constructor(api: TitlesApi, repository: CatalogRepository, memberId: string) {
    this.api = api
    this.repository = repository
    this.memberId = memberId
  }

  async saveReview({ kind, externalId }: TitleRef, rating: number, text: string): Promise<void> {
    const { work } = await this.api.saveReview(kind, externalId, rating, text)
    this.mirror(work, { review: { rating, text } })
  }

  async saveWatch({ kind, externalId }: TitleRef, status: WatchStatus): Promise<void> {
    const { work } = await this.api.saveWatch(kind, externalId, status)
    this.mirror(work, { watch: status })
  }

  async removeWatch({ kind, externalId }: TitleRef): Promise<void> {
    const { work } = await this.api.title(kind, externalId)
    if (!work) {
      // Only this browser knows the entry (saved before the server did), so there is nothing to delete there.
      this.repository.removeMirroredWatch(this.memberId, { kind, externalId })
      return
    }
    try {
      await this.api.removeWatch(work.id)
    } catch (caught) {
      if (!(caught instanceof TitlesError && caught.status === 404)) throw caught
    }
    this.mirror(work, { watch: null })
  }

  private mirror(work: ServerWork, change: MirrorChange): void {
    this.repository.mirrorTitle(toLocalWork(work, this.memberId), this.memberId, change)
  }
}

const toLocalWork = (work: ServerWork, createdBy: string): Work => ({
  id: work.id,
  kind: work.kind,
  title: work.title,
  year: work.year,
  genres: work.genres,
  synopsis: work.synopsis,
  coverUrl: work.coverUrl,
  createdBy,
  source: work.source ?? undefined,
  externalId: work.externalId ?? undefined,
})
