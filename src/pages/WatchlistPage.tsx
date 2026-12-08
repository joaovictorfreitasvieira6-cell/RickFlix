import { useState } from 'react'
import { Link } from 'react-router-dom'
import { WorkCover } from '../components/WorkCover'
import { KIND_LABELS, wantLabel } from '../domain/kinds'
import type { WatchEntry, Work } from '../domain/types'
import { useCatalog } from '../state/useCatalog'
import { titleRef } from '../titles/titlePaths'
import { messageOf } from '../titles/useLoad'
import { buildWatchlistRows } from './watchlistData'

/** What you want to watch or play. New titles are added from their page, reached through Explorar. */
export function WatchlistPage() {
  const { snapshot, currentMemberId, titles, setWatchStatus, removeFromWatchlist } = useCatalog()
  const rows = buildWatchlistRows(snapshot.works, snapshot.watchlist, currentMemberId)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  /** TMDB titles are saved on the server; games and old entries only exist in this browser. */
  async function change(entry: WatchEntry, work: Work, status: WatchEntry['status'] | null) {
    const ref = titleRef(work)
    if (!ref) {
      if (status) setWatchStatus(entry.id, status)
      else removeFromWatchlist(entry.id)
      return
    }
    setBusyId(entry.id)
    setError(null)
    try {
      await (status ? titles.saveWatch(ref, status) : titles.removeWatch(ref))
    } catch (caught) {
      setError(messageOf(caught))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1>Minha Dimensão</h1>
        <p className="muted">
          {rows.filter((row) => row.entry.status === 'want').length} para fazer,{' '}
          {rows.filter((row) => row.entry.status === 'done').length} concluídas.
        </p>
      </header>

      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}

      <section className="panel" aria-labelledby="list-title">
        <h2 id="list-title">Sua lista</h2>
        {rows.length === 0 ? (
          <p className="empty">
            Sua lista está vazia. <Link to="/explore">Explore</Link> e toque em “Quero assistir”.
          </p>
        ) : (
          <ul className="watchlist">
            {rows.map(({ entry, work }) => (
              <li
                key={entry.id}
                className={entry.status === 'done' ? 'watchlist__item watchlist__item--done' : 'watchlist__item'}
              >
                <Link to={`/works/${work.id}`} className="thumb-link">
                  <span aria-hidden="true">
                    <WorkCover work={work} className="thumb" />
                  </span>
                  {work.title}
                </Link>
                <span className="muted">{KIND_LABELS[work.kind]}</span>
                <span className="tag">{entry.status === 'done' ? 'Concluída' : wantLabel(work.kind)}</span>
                <div className="watchlist__actions">
                  <button
                    type="button"
                    className="button"
                    disabled={busyId === entry.id}
                    onClick={() => change(entry, work, entry.status === 'done' ? 'want' : 'done')}
                  >
                    {entry.status === 'done' ? 'Marcar como pendente' : 'Marcar como concluída'}
                  </button>
                  <button
                    type="button"
                    className="button button--danger"
                    disabled={busyId === entry.id}
                    onClick={() => change(entry, work, null)}
                  >
                    Remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
