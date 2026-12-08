import { KIND_LABELS, wantLabel } from '../domain/kinds'
import { Link, Navigate, useParams } from 'react-router-dom'
import { titleRef, titleUrl } from '../titles/titlePaths'
import { useCatalog } from '../state/useCatalog'
import { averageRating, ratingDistribution, reviewsForWork } from '../domain/stats'
import { WorkCover } from '../components/WorkCover'
import { StarRating } from '../components/StarRating'
import { ReviewForm } from '../components/ReviewForm'
import { ReviewList } from '../components/ReviewList'
import { RatingDistribution } from '../components/Charts'

/** Single work: cover, description, group average, your own rating and review, and friends' reviews. */
export function WorkPage() {
  const { workId } = useParams()
  const { snapshot, currentMemberId, addReview, addToWatchlist } = useCatalog()
  const work = snapshot.works.find((item) => item.id === workId)

  if (!work) {
    return (
      <div className="page">
        <p className="empty">
          Obra não encontrada. <Link to="/explore">Voltar ao catálogo</Link>
        </p>
      </div>
    )
  }

  // TMDB titles have one page, which reads and writes on the server.
  const ref = titleRef(work)
  if (ref) return <Navigate to={titleUrl(ref)} replace />

  const workReviews = reviewsForWork(snapshot.reviews, work.id)
  const mine = workReviews.find((review) => review.memberId === currentMemberId)
  const friendReviews = workReviews.filter((review) => review.memberId !== currentMemberId)
  const inMyList = snapshot.watchlist.some((entry) => entry.workId === work.id && entry.memberId === currentMemberId)

  return (
    <div className="page">
      <header className="work-hero">
        <WorkCover work={work} className="work-hero__cover" />
        <div>
          <h1>{work.title}</h1>
          <p className="muted">
            {work.year ?? 'Ano desconhecido'} · {KIND_LABELS[work.kind]} · adicionada por{' '}
            {snapshot.members.find((m) => m.id === work.createdBy)?.name ?? '—'}
          </p>
          <ul className="tags" aria-label="Gêneros">
            {work.genres.map((genre) => (
              <li key={genre} className="tag">
                {genre}
              </li>
            ))}
          </ul>
          <p>{work.synopsis}</p>
          <div className="work-hero__actions">
            <StarRating value={averageRating(workReviews)} label="Média do grupo" />
            <span className="muted">{workReviews.length} avaliação(ões)</span>
            <button type="button" className="button" onClick={() => addToWatchlist(work.id)} disabled={inMyList}>
              {inMyList ? 'Já está na sua lista' : wantLabel(work.kind)}
            </button>
          </div>
        </div>
      </header>

      <div className="grid-2">
        <section className="panel" aria-labelledby="my-review-title">
          <h2 id="my-review-title">{mine ? 'Sua avaliação' : 'Avalie esta obra'}</h2>
          <ReviewForm
            key={mine?.id ?? 'new'}
            initialRating={mine?.rating ?? 0}
            initialText={mine?.text ?? ''}
            onSubmit={(rating, text) => {
              addReview(work.id, rating, text)
            }}
          />
        </section>

        <section className="panel" aria-labelledby="distribution-title">
          <h2 id="distribution-title">Distribuição das notas</h2>
          <RatingDistribution counts={ratingDistribution(workReviews)} />
        </section>
      </div>

      <section className="panel" aria-labelledby="friends-reviews-title">
        <h2 id="friends-reviews-title">Avaliações dos amigos</h2>
        <ReviewList
          reviews={friendReviews}
          members={snapshot.members}
          emptyText="Nenhum amigo avaliou esta obra ainda."
        />
      </section>
    </div>
  )
}
