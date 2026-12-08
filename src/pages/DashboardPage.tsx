import { useCatalog } from '../state/useCatalog'
import {
  averageForWork,
  averageRating,
  memberStats,
  reviewsByMember,
  reviewsForWork,
  topRatedWorks,
} from '../domain/stats'
import { FeaturedWork } from '../components/FeaturedWork'
import { ShelfRow } from '../components/ShelfRow'
import { ReviewList } from '../components/ReviewList'
import { StatCard } from '../components/StatCard'
import { RECENT_WORKS_LIMIT, latestFriendReviews, recentWorks } from './dashboardData'

const SHELF_LIMIT = 12

/** Home: one featured work, shelves of recent and best-rated works, friends' latest reviews, and personal stats. */
export function DashboardPage() {
  const { snapshot, currentMemberId } = useCatalog()
  const recent = recentWorks(snapshot.works, snapshot.reviews, RECENT_WORKS_LIMIT)
  const featured = recent[0]
  const topMovies = topRatedWorks(snapshot.works, snapshot.reviews, 'movie', SHELF_LIMIT)
  const topGames = topRatedWorks(snapshot.works, snapshot.reviews, 'game', SHELF_LIMIT)
  const friendReviews = latestFriendReviews(snapshot.reviews, currentMemberId, 5)

  const mine = memberStats(reviewsByMember(snapshot.reviews, currentMemberId), snapshot.works)
  const groupAverage = averageRating(snapshot.reviews)

  return (
    <div className="page dashboard">
      <header className="page__header">
        <h1>Painel</h1>
        <p className="muted">O que o grupo está assistindo e jogando.</p>
      </header>

      {featured ? (
        <FeaturedWork
          work={featured}
          averageRating={averageForWork(snapshot.reviews, featured.id)}
          reviewCount={reviewsForWork(snapshot.reviews, featured.id).length}
        />
      ) : (
        <p className="empty">Nenhuma obra cadastrada ainda.</p>
      )}

      <section className="panel" aria-labelledby="stats-title">
        <h2 id="stats-title">Suas estatísticas</h2>
        <div className="stat-grid">
          <StatCard label="Avaliações" value={mine.reviewCount} />
          <StatCard label="Sua média" value={mine.averageGiven.toFixed(1)} hint="de 5 estrelas" />
          <StatCard label="Média do grupo" value={groupAverage.toFixed(1)} hint={`${snapshot.reviews.length} notas`} />
          <StatCard label="Gênero favorito" value={mine.favouriteGenre ?? '—'} />
        </div>
      </section>

      <ShelfRow title="Adicionadas recentemente" works={recent.slice(1)} emptyText="Nenhuma outra obra ainda." />
      <ShelfRow title="Filmes mais bem avaliados" works={topMovies} emptyText="Nenhum filme avaliado ainda." />
      <ShelfRow title="Jogos mais bem avaliados" works={topGames} emptyText="Nenhum jogo avaliado ainda." />

      <section className="panel" aria-labelledby="friends-title">
        <h2 id="friends-title">Últimas avaliações dos amigos</h2>
        <ReviewList
          reviews={friendReviews}
          members={snapshot.members}
          emptyText="Os amigos ainda não avaliaram nada."
        />
      </section>
    </div>
  )
}
