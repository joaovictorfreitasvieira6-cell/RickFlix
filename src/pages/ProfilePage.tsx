import { useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { memberStats, reviewsByMember } from '../domain/stats'
import { hasManualTop, topWorksFor } from '../domain/profile'
import type { ProfilePatch } from '../domain/types'
import { StarRating } from '../components/StarRating'
import { StatCard } from '../components/StatCard'
import { ProfileHeader } from '../components/ProfileHeader'
import { ProfileEditor } from '../components/ProfileEditor'
import { TopShowcase } from '../components/TopShowcase'
import { WorkCover } from '../components/WorkCover'
import { STORAGE_FULL_MESSAGE } from '../services/repository'
import { wallpaperStyle } from '../theme/theme'
import { memberHistory } from './profileData'

const TOP_LIMIT = 5

/** Profile of a friend: banner and picture, favourite films and games, statistics and rating history. */
export function ProfilePage() {
  const { memberId = 'me' } = useParams()
  const { snapshot, currentMemberId, updateProfile } = useCatalog()
  const [editing, setEditing] = useState(false)
  const member = snapshot.members.find((item) => item.id === memberId)

  if (!member) {
    return (
      <div className="page">
        <p className="empty">
          Perfil não encontrado. <Link to="/profile">Voltar</Link>
        </p>
      </div>
    )
  }

  const isOwn = member.id === currentMemberId
  const stats = memberStats(reviewsByMember(snapshot.reviews, member.id), snapshot.works)
  const topMovies = topWorksFor(member, snapshot.works, snapshot.reviews, 'movie').slice(0, TOP_LIMIT)
  const topGames = topWorksFor(member, snapshot.works, snapshot.reviews, 'game').slice(0, TOP_LIMIT)
  const topSeries = topWorksFor(member, snapshot.works, snapshot.reviews, 'series').slice(0, TOP_LIMIT)
  const history = memberHistory(snapshot.works, snapshot.reviews, member.id)

  function handleSave(patch: ProfilePatch): string | null {
    try {
      updateProfile(patch)
      setEditing(false)
      return null
    } catch (caught) {
      return caught instanceof Error ? caught.message : STORAGE_FULL_MESSAGE
    }
  }

  return (
    <div className={member.bannerUrl ? 'page page--wallpaper' : 'page'}>
      {member.bannerUrl && (
        <div className="profile-wallpaper" style={wallpaperStyle(member.bannerUrl)} aria-hidden="true" />
      )}
      <nav className="member-picker" aria-label="Amigos">
        {snapshot.members.map((item) => (
          <NavLink
            key={item.id}
            to={`/profile/${item.id}`}
            className={({ isActive }) => (isActive ? 'chip chip--active' : 'chip')}
          >
            {item.name}
          </NavLink>
        ))}
      </nav>

      <ProfileHeader member={member} isOwn={isOwn} editing={editing} onToggleEdit={() => setEditing((open) => !open)} />

      {isOwn && editing && (
        <ProfileEditor member={member} works={snapshot.works} onSave={handleSave} onCancel={() => setEditing(false)} />
      )}

      <div className="grid-2">
        <TopShowcase
          title="Top filmes"
          works={topMovies}
          manual={hasManualTop(member, snapshot.works, 'movie')}
          emptyText="Nenhum filme avaliado ainda."
        />
        <TopShowcase title="Top séries" works={topSeries} manual={false} emptyText="Nenhuma série avaliada ainda." />
        <TopShowcase
          title="Top jogos"
          works={topGames}
          manual={hasManualTop(member, snapshot.works, 'game')}
          emptyText="Nenhum jogo avaliado ainda."
        />
      </div>

      <div className="stat-grid">
        <StatCard label="Avaliações" value={stats.reviewCount} />
        <StatCard label="Média dada" value={stats.averageGiven.toFixed(1)} hint="de 5 estrelas" />
        <StatCard label="Filmes" value={stats.kindCounts.movie} />
        <StatCard label="Séries" value={stats.kindCounts.series} />
        <StatCard label="Jogos" value={stats.kindCounts.game} />
        <StatCard label="Gênero favorito" value={stats.favouriteGenre ?? '—'} />
      </div>

      <section className="panel" aria-labelledby="history">
        <h2 id="history">Histórico de avaliações</h2>
        {history.length === 0 ? (
          <p className="empty">Nenhuma avaliação ainda.</p>
        ) : (
          <ul className="history">
            {history.map(({ review, work }) => (
              <li key={review.id}>
                <Link to={`/works/${work.id}`} className="thumb-link">
                  <span aria-hidden="true">
                    <WorkCover work={work} className="thumb" />
                  </span>
                  {work.title}
                </Link>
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
