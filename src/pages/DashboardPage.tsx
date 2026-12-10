import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FeaturedWork } from '../components/FeaturedWork'
import { LoadError } from '../components/LoadError'
import { ShelfRow } from '../components/ShelfRow'
import { StarRating } from '../components/StarRating'
import { StatCard } from '../components/StatCard'
import { WorkCover } from '../components/WorkCover'
import { averageForWork, memberStats, reviewsByMember } from '../domain/stats'
import type { Review, WorkKind, Work } from '../domain/types'
import { useCatalog } from '../state/useCatalog'
import { GENRES, genreUrl } from '../titles/genres'
import type { BrowseList, ServerWork } from '../titles/TitlesApi'
import { asWork, titleRef, titleUrl } from '../titles/titlePaths'
import { useTitlesApi } from '../titles/titlesStore'
import { useInView } from '../titles/useInView'
import { useLoad } from '../titles/useLoad'

const SHELF_LIMIT = 12
const FEED_LIMIT = 6

interface ShelfSpec {
  title: string
  kind: WorkKind
  list: BrowseList
  genre?: number | string
}

const CATEGORIES: ShelfSpec[] = (['movie', 'series', 'game'] as const).flatMap((kind) =>
  GENRES[kind].flatMap(({ id, shelf }) => (shelf ? [{ title: shelf, kind, list: 'popular' as const, genre: id }] : [])),
)

const SHELVES: ShelfSpec[] = [
  { title: 'Filmes populares', kind: 'movie', list: 'popular' },
  { title: 'Séries populares', kind: 'series', list: 'popular' },
]

const linkFor = (work: Work) => {
  const ref = titleRef(work)
  return ref ? titleUrl(ref) : `/works/${work.id}`
}

/** Home: what is trending on TMDB and RAWG, the group's latest ratings and your numbers. */
export function DashboardPage() {
  const { snapshot, currentMemberId } = useCatalog()
  const mine = memberStats(reviewsByMember(snapshot.reviews, currentMemberId), snapshot.works)

  return (
    <div className="page dashboard">
      <header className="page__header">
        <h1>Painel</h1>
        <p className="muted">O que está em alta e o que o grupo achou.</p>
      </header>

      <section className="tv-monitor" aria-label="TV Interdimensional">
        <div className="tv-monitor__bar">
          <span className="tv-monitor__signal">
            <i className="tv-monitor__pulse" aria-hidden="true" />
            TV INTERDIMENSIONAL
          </span>
          <span className="mono-meta">SINAL C-137</span>
        </div>
        <div className="tv-monitor__screen"><TrendingMovies /></div>
      </section>
      <LazyShelf title="Séries em alta" kind="series" list="trending" />
      <LazyShelf title="Jogos em alta" kind="game" list="trending" />
      {CATEGORIES.map((shelf) => (
        <LazyShelf key={shelf.title} {...shelf} />
      ))}
      <Group />

      {mine.reviewCount > 0 && (
        <section className="panel" aria-labelledby="stats-title">
          <h2 id="stats-title">Suas estatísticas</h2>
          <div className="stat-grid">
            <StatCard label="Avaliações" value={mine.reviewCount} />
            <StatCard label="Sua média" value={mine.averageGiven.toFixed(1)} hint="de 5 estrelas" />
            <StatCard label="Gênero favorito" value={mine.favouriteGenre ?? '—'} />
          </div>
        </section>
      )}

      {SHELVES.map((shelf) => (
        <LazyShelf key={shelf.title} {...shelf} />
      ))}
    </div>
  )
}

/** The first trending film as the highlight, the next ones as a shelf. */
function TrendingMovies() {
  const api = useTitlesApi()
  const { data, error, reload } = useLoad(() => api.browse('movie', 'trending', 1))

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <p role="status">Carregando os destaques…</p>
  const [first, ...rest] = data.results.map(asWork)
  return (
    <>
      {first && <FeaturedWork work={first} to={linkFor(first)} />}
      <ShelfRow
        title="Filmes em alta"
        works={rest.slice(0, SHELF_LIMIT)}
        emptyText="Nada em alta agora."
        linkFor={linkFor}
      />
    </>
  )
}

/** Asks for its list only when it comes near the screen, so the Painel does not fire every request at once. */
function LazyShelf(spec: ShelfSpec) {
  const [ref, visible] = useInView()
  return <div ref={ref}>{visible ? <Shelf {...spec} /> : <PendingShelf title={spec.title} />}</div>
}

/** Holds the shelf's place, with about the same height. */
function PendingShelf({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="shelf shelf--pending" aria-label={title}>
      <header className="shelf__head">
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  )
}

function Shelf({ title, kind, list, genre }: ShelfSpec) {
  const api = useTitlesApi()
  const { data, error, loading, reload } = useLoad(() => api.browse(kind, list, 1, genre))

  if (error || !data) {
    return (
      <PendingShelf title={title}>
        {error && !loading ? <LoadError message={error} onRetry={reload} /> : <p role="status">Carregando…</p>}
      </PendingShelf>
    )
  }
  const works = data.results.slice(0, SHELF_LIMIT).map(asWork)
  return (
    <ShelfRow
      title={title}
      works={works}
      emptyText="Nada por aqui agora."
      linkFor={linkFor}
      moreHref={genre === undefined ? undefined : genreUrl(kind, genre)}
    />
  )
}

/** What the group rated and listed, read from the server. */
function Group() {
  const api = useTitlesApi()
  const { data, error, reload } = useLoad(() => api.group())

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <p role="status">Carregando avaliações…</p>

  const works = data.works.map(toWork)
  const workById = new Map(works.map((work) => [work.id, work]))
  const reviews: Review[] = data.reviews.map((review) => ({ ...review, createdAt: review.updatedAt }))
  const nameById = new Map(data.members.map((member) => [member.id, member.name]))
  const best = [...works]
    .filter((work) => reviews.some((review) => review.workId === work.id))
    .sort((a, b) => averageForWork(reviews, b.id) - averageForWork(reviews, a.id) || a.title.localeCompare(b.title))
  const feed = reviews.flatMap((review) => {
    const work = workById.get(review.workId)
    return work ? [{ review, work, name: nameById.get(review.memberId) ?? 'Desconhecido' }] : []
  })

  return (
    <>
      {works.length > 0 && (
        <ShelfRow title="Adicionadas recentemente" works={works.slice(0, SHELF_LIMIT)} emptyText="" linkFor={linkFor} />
      )}
      {best.length > 0 && (
        <ShelfRow title="Mais bem avaliados" works={best.slice(0, SHELF_LIMIT)} emptyText="" linkFor={linkFor} />
      )}
      <section className="panel" aria-labelledby="feed-title">
        <h2 id="feed-title">Últimas avaliações do grupo</h2>
        {feed.length === 0 ? (
          <p className="empty">
            Ninguém avaliou nada ainda. <Link to="/explore">Explore</Link> e dê a primeira nota.
          </p>
        ) : (
          <ul className="review-list">
            {feed.slice(0, FEED_LIMIT).map(({ review, work, name }) => (
              <li key={review.id} className="review-list__item feed-item">
                <Link to={linkFor(work)} aria-label={work.title}>
                  <WorkCover work={work} className="thumb" />
                </Link>
                <div>
                  <header>
                    <strong>{name}</strong>
                    <StarRating value={review.rating} label={`Nota de ${name}`} />
                  </header>
                  <Link to={linkFor(work)}>{work.title}</Link>
                  {review.text && <p>{review.text}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

const toWork = (work: ServerWork): Work => ({
  ...work,
  createdBy: '',
  source: work.source ?? undefined,
  externalId: work.externalId ?? undefined,
})
