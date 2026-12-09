import type { ExternalWorkResult } from '../domain/externalWork'
import type { WorkKind } from '../domain/types'
import { TitlesError, type GroupCatalog, type ServerWork, type TitlesApi } from '../titles/TitlesApi'

export const result = (kind: WorkKind, externalId: string, title: string): ExternalWorkResult => ({
  source: kind === 'game' ? 'rawg' : 'tmdb',
  externalId,
  kind,
  title,
  year: 1999,
  genres: ['Drama'],
  synopsis: 'Sinopse.',
  coverUrl: `https://image.tmdb.org/t/p/w342/${externalId}.jpg`,
})

export const serverWork = (item: ExternalWorkResult): ServerWork => ({ ...item, id: `srv-${item.externalId}` })

/** In-memory server. Set `failWrites` to make saving fail. */
export class FakeTitlesApi implements TitlesApi {
  failWrites = false
  readonly calls: string[] = []
  readonly catalog: GroupCatalog = { works: [], reviews: [], members: [{ id: 'me', name: 'Você' }] }
  readonly watch = new Map<string, 'want' | 'done'>()
  readonly titles: ExternalWorkResult[]

  constructor(titles = [result('movie', '603', 'Matrix'), result('series', '603', 'Série Teste')]) {
    this.titles = titles
  }

  /** Genre ids whose list fails. */
  readonly failGenres = new Set<number | string>()

  async browse(kind: WorkKind, list: string, page: number, genre?: number | string) {
    this.calls.push(`browse ${kind} ${list} ${page}${genre === undefined ? '' : ` ${genre}`}`)
    if (genre !== undefined && this.failGenres.has(genre)) throw new TitlesError('Falhou.', 500)
    const results = this.titles.filter((item) => item.kind === kind)
    return { results: page === 1 ? results : [result(kind, '700', 'Da página 2')], page, totalPages: 2 }
  }

  async title(kind: WorkKind, externalId: string) {
    const title = this.find(kind, externalId)
    const work = this.catalog.works.find((item) => item.id === `srv-${externalId}` && item.kind === kind) ?? null
    const reviews = this.catalog.reviews
      .filter((review) => review.workId === work?.id)
      .map((review) => ({
        ...review,
        memberName: this.catalog.members.find((member) => member.id === review.memberId)?.name ?? '',
      }))
    return { title, work, reviews, watchStatus: (work && this.watch.get(work.id)) ?? null }
  }

  async saveReview(kind: WorkKind, externalId: string, rating: number, text: string) {
    const work = this.write(kind, externalId)
    this.catalog.reviews.unshift({
      id: `rev-${this.catalog.reviews.length}`,
      workId: work.id,
      memberId: 'me',
      rating,
      text,
      updatedAt: '2026-12-01T00:00:00.000Z',
    })
    return { work }
  }

  async saveWatch(kind: WorkKind, externalId: string, status: 'want' | 'done') {
    const work = this.write(kind, externalId)
    this.watch.set(work.id, status)
    return { work }
  }

  async removeWatch(workId: string) {
    if (this.failWrites) throw new TitlesError('Falhou.', 500)
    this.watch.delete(workId)
  }

  async group() {
    return structuredClone(this.catalog)
  }

  private find(kind: WorkKind, externalId: string) {
    const title = this.titles.find((item) => item.kind === kind && item.externalId === externalId)
    if (!title) throw new TitlesError('Título não encontrado.', 404)
    return title
  }

  private write(kind: WorkKind, externalId: string) {
    if (this.failWrites) throw new TitlesError('O servidor não respondeu como esperado (erro 500).', 500)
    const work = serverWork(this.find(kind, externalId))
    if (!this.catalog.works.some((item) => item.id === work.id && item.kind === kind)) this.catalog.works.unshift(work)
    return work
  }
}
