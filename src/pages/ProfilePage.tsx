import { Link, NavLink, useParams } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { memberStats, reviewsByMember } from '../domain/stats'
import { StarRating } from '../components/StarRating'
import { StatCard } from '../components/StatCard'
import { bestRatedByMember, memberHistory } from './profileData'

const TOP_LIMIT = 5

/** Profile of one friend: statistics, best films and games, and the history of their ratings. */
export function ProfilePage() {
  const { memberId = 'me' } = useParams()
  const { snapshot } = useCatalog()
  const member = snapshot.members.find((item) => item.id === memberId)

  if (!member) {
    return <div className="page"><p className="empty">Perfil não encontrado. <Link to="/profile">Voltar</Link></p></div>
  }

  const stats = memberStats(reviewsByMember(snapshot.reviews, member.id), snapshot.works)
  const bestMovies = bestRatedByMember(snapshot.works, snapshot.reviews, member.id, 'movie', TOP_LIMIT)
  const bestGames = bestRatedByMember(snapshot.works, snapshot.reviews, member.id, 'game', TOP_LIMIT)
  const history = memberHistory(snapshot.works, snapshot.reviews, member.id)

  return (
    <div className="page">
      <nav className="member-picker" aria-label="Amigos">
        {snapshot.members.map((item) => (
          <NavLink key={item.id} to={`/profile/${item.id}`} className={({ isActive }) => (isActive ? 'chip chip--active' : 'chip')}>
            {item.name}
          </NavLink>
        ))}
      </nav>

      <header className="page__header">
        <h1>{member.name}</h1>
        <p className="muted">@{member.handle}</p>
      </header>

      <div className="stat-grid">
        <StatCard label="Avaliações" value={stats.reviewCount} />
        <StatCard label="Média dada" value={stats.averageGiven.toFixed(1)} hint="de 5 estrelas" />
        <StatCard label="Filmes" value={stats.kindCounts.movie} />
        <StatCard label="Jogos" value={stats.kindCounts.game} />
        <StatCard label="Gênero favorito" value={stats.favouriteGenre ?? '—'} />
      </div>

      <div className="grid-2">
        <section className="panel" aria-labelledby="best-movies">
          <h2 id="best-movies">Melhores filmes</h2>
          <RankedList items={bestMovies} emptyText="Nenhum filme avaliado." />
        </section>
        <section className="panel" aria-labelledby="best-games">
          <h2 id="best-games">Melhores jogos</h2>
          <RankedList items={bestGames} emptyText="Nenhum jogo avaliado." />
        </section>
      </div>

      <section className="panel" aria-labelledby="history">
        <h2 id="history">Histórico de avaliações</h2>
        {history.length === 0
          ? <p className="empty">Nenhuma avaliação ainda.</p>
          : (
            <ul className="history">
              {history.map(({ review, work }) => (
                <li key={review.id}>
                  <Link to={`/works/${work.id}`}>{work.title}</Link>
                  <StarRating value={review.rating} label={`Nota para ${work.title}`} />
                  {review.text && <p className="muted">{review.text}</p>}
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  )
}

function RankedList({ items, emptyText }: { items: ReturnType<typeof bestRatedByMember>; emptyText: string }) {
  if (items.length === 0) return <p className="empty">{emptyText}</p>
  return (
    <ol className="ranked">
      {items.map(({ work, rating }) => (
        <li key={work.id}>
          <Link to={`/works/${work.id}`}>{work.title}</Link>
          <StarRating value={rating} label={`Nota para ${work.title}`} />
        </li>
      ))}
    </ol>
  )
}
