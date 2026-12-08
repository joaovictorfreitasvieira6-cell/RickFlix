import { Link } from 'react-router-dom'
import { FeaturedWork } from '../components/FeaturedWork'
import { LoadError } from '../components/LoadError'
import { ShelfRow } from '../components/ShelfRow'
import { StarRating } from '../components/StarRating'
import { StatCard } from '../components/StatCard'
import { WorkCover } from '../components/WorkCover'
import { averageForWork, memberStats, reviewsByMember } from '../domain/stats'
import type { Review, TitleKind, Work } from '../domain/types'
import { useCatalog } from '../state/useCatalog'
import type { BrowseList, ServerWork } from '../titles/TitlesApi'
import { asWork, titleRef, titleUrl } from '../titles/titlePaths'
import { useTitlesApi } from '../titles/titlesStore'
import { useLoad } from '../titles/useLoad'

const SHELF_LIMIT = 12
const FEED_LIMIT = 6

const SHELVES: Array<{ title: string; kind: TitleKind; list: BrowseList }> = [
  { title: 'Séries em alta', kind: 'series', list: 'trending' },
  { title: 'Filmes populares', kind: 'movie', list: 'popular' },
  { title: 'Séries populares', kind: 'series', list: 'popular' },
]

const linkFor = (work: Work) => {
  const ref = titleRef(work)
  return ref ? titleUrl(ref) : `/works/${work.id}`
}

/** Home: what is trending on TMDB, the group's latest ratings and your numbers. */
export function DashboardPage() {
  const { snapshot, currentMemberId } = useCatalog()
  const mine = memberStats(reviewsByMember(snapshot.reviews, currentMemberId), snapshot.works)

  return (
    <div className="page dashboard">
      <header className="page__header">
        <h1>Painel</h1>
        <p className="muted">O que está em alta e o que o grupo achou.</p>
      </header>

      <TrendingMovies />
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
        <Shelf key={shelf.title} {...shelf} />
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

function Shelf({ title, kind, list }: { title: string; kind: TitleKind; list: BrowseList }) {
  const api = useTitlesApi()
  const { data, error, reload } = useLoad(() => api.browse(kind, list, 1))

  if (error) return <LoadError message={`${title}: ${error}`} onRetry={reload} />
  if (!data) return <p role="status">Carregando {title.toLowerCase()}…</p>
  const works = data.results.slice(0, SHELF_LIMIT).map(asWork)
  return <ShelfRow title={title} works={works} emptyText="Nada por aqui agora." linkFor={linkFor} />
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
