import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { RatingDistribution } from '../components/Charts'
import { LoadError } from '../components/LoadError'
import { ReviewForm } from '../components/ReviewForm'
import { ReviewList } from '../components/ReviewList'
import { StarRating } from '../components/StarRating'
import { WorkCover } from '../components/WorkCover'
import { KIND_LABELS, wantLabel } from '../domain/kinds'
import { averageRating, ratingDistribution } from '../domain/stats'
import type { Review, WorkKind } from '../domain/types'
import { useCatalog } from '../state/useCatalog'
import { asWork } from '../titles/titlePaths'
import { useTitlesApi } from '../titles/titlesStore'
import { messageOf, useLoad } from '../titles/useLoad'

export function TitlePage() {
  const { kind, externalId = '' } = useParams()
  if (kind !== 'movie' && kind !== 'series' && kind !== 'game') return <NotATitle />
  return <Title key={`${kind}:${externalId}`} kind={kind} externalId={externalId} />
}

function NotATitle() {
  return (
    <div className="page">
      <p className="empty">
        Título não encontrado. <Link to="/explore">Voltar ao Explorar</Link>
      </p>
    </div>
  )
}

/** A TMDB or RAWG title: its data, the group's ratings (from the server), your rating and "want to watch/play". */
function Title({ kind, externalId }: { kind: WorkKind; externalId: string }) {
  const api = useTitlesApi()
  const { titles } = useCatalog()
  const { member } = useSession()
  const { data, error, reload } = useLoad(() => api.title(kind, externalId))
  const [notice, setNotice] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (!data) {
    return (
      <div className="page">
        {error ? <LoadError message={error} onRetry={reload} /> : <p role="status">Carregando…</p>}
        <Link to="/explore">Voltar ao Explorar</Link>
      </div>
    )
  }

  const work = asWork(data.title)
  const reviews: Review[] = data.reviews.map((review) => ({ ...review, createdAt: review.updatedAt }))
  const mine = reviews.find((review) => review.memberId === member?.id)
  const friends = reviews.filter((review) => review.memberId !== member?.id)
  const members = data.reviews.map((review) => ({ id: review.memberId, name: review.memberName, handle: '' }))

  async function saveReview(rating: number, text: string) {
    setNotice(null)
    await titles.saveReview({ kind, externalId }, rating, text)
    setNotice('Avaliação salva.')
    reload()
  }

  async function wantToWatch() {
    setSaving(true)
    setListError(null)
    try {
      await titles.saveWatch({ kind, externalId }, 'want')
      reload()
    } catch (caught) {
      setListError(messageOf(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <header className="work-hero">
        <WorkCover work={work} className="work-hero__cover" />
        <div>
          <h1>{work.title}</h1>
          <p className="muted">
            {work.year ?? 'Ano desconhecido'} · {KIND_LABELS[work.kind]}
          </p>
          <ul className="tags" aria-label="Gêneros">
            {work.genres.map((genre) => (
              <li key={genre} className="tag">
                {genre}
              </li>
            ))}
          </ul>
          {data.title.platforms && data.title.platforms.length > 0 && (
            <p className="muted">Plataformas: {data.title.platforms.join(', ')}</p>
          )}
          <p className="synopsis">
            {work.synopsis || (kind === 'game' ? 'Sem sinopse.' : 'Sem sinopse em português.')}
          </p>
          <div className="work-hero__actions">
            <StarRating value={averageRating(reviews)} label="Média do grupo" />
            <span className="muted">{reviews.length} avaliação(ões)</span>
            <button type="button" className="button" onClick={wantToWatch} disabled={saving || !!data.watchStatus}>
              {data.watchStatus ? 'Já está na sua lista' : wantLabel(kind)}
            </button>
          </div>
          {listError && (
            <p className="form__error" role="alert">
              {listError}
            </p>
          )}
        </div>
      </header>

      <div className="grid-2">
        <section className="panel" aria-labelledby="my-review-title">
          <h2 id="my-review-title">{mine ? 'Sua avaliação' : 'Avalie'}</h2>
          <ReviewForm
            key={mine?.id ?? 'new'}
            initialRating={mine?.rating ?? 0}
            initialText={mine?.text ?? ''}
            onSubmit={saveReview}
          />
          {notice && <p role="status">{notice}</p>}
        </section>

        <section className="panel" aria-labelledby="distribution-title">
          <h2 id="distribution-title">Distribuição das notas</h2>
          <RatingDistribution counts={ratingDistribution(reviews)} />
        </section>
      </div>

      <section className="panel" aria-labelledby="friends-reviews-title">
        <h2 id="friends-reviews-title">Avaliações dos amigos</h2>
        <ReviewList reviews={friends} members={members} emptyText="Nenhum amigo avaliou ainda." />
      </section>
    </div>
  )
}
