import { useState } from 'react'
import { useCatalog } from '../state/useCatalog'
import { averageRating, memberStats, reviewsByMember } from '../domain/stats'
import { CoverCarousel } from '../components/CoverCarousel'
import { DetailPanel } from '../components/DetailPanel'
import { ReviewList } from '../components/ReviewList'
import { StatCard } from '../components/StatCard'
import { RECENT_WORKS_LIMIT, latestFriendReviews, recentWorks } from './dashboardData'

/** Home: recent works with a detail panel, latest reviews from friends, and personal statistics. */
export function DashboardPage() {
  const { snapshot, currentMemberId } = useCatalog()
  const works = recentWorks(snapshot.works, snapshot.reviews, RECENT_WORKS_LIMIT)
  const [selectedId, setSelectedId] = useState<string | null>(works[0]?.id ?? null)
  const selected = works.find((work) => work.id === selectedId) ?? works[0]

  const mine = memberStats(reviewsByMember(snapshot.reviews, currentMemberId), snapshot.works)
  const groupAverage = averageRating(snapshot.reviews)
  const friendReviews = latestFriendReviews(snapshot.reviews, currentMemberId, 5)

  return (
    <div className="page">
      <header className="page__header">
        <h1>Dashboard</h1>
        <p className="muted">Filmes e jogos recentes, e o que o grupo está achando.</p>
      </header>

      <section aria-labelledby="recent-title">
        <h2 id="recent-title" className="visually-hidden">Obras recentes</h2>
        <CoverCarousel works={works} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
        {selected && <DetailPanel work={selected} reviews={snapshot.reviews} currentMemberId={currentMemberId} />}
      </section>

      <div className="grid-2">
        <section className="panel" aria-labelledby="friends-title">
          <h2 id="friends-title">Últimas avaliações dos amigos</h2>
          <ReviewList reviews={friendReviews} members={snapshot.members} emptyText="Os amigos ainda não avaliaram nada." />
        </section>

        <section className="panel" aria-labelledby="stats-title">
          <h2 id="stats-title">Suas estatísticas</h2>
          <div className="stat-grid">
            <StatCard label="Avaliações" value={mine.reviewCount} />
            <StatCard label="Sua média" value={mine.averageGiven.toFixed(1)} hint="de 5 estrelas" />
            <StatCard label="Média do grupo" value={groupAverage.toFixed(1)} hint={`${snapshot.reviews.length} notas`} />
            <StatCard label="Gênero favorito" value={mine.favouriteGenre ?? '—'} />
          </div>
        </section>
      </div>
    </div>
  )
}
