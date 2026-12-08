import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { buildWatchlistRows, worksNotInList } from './watchlistData'

/** Personal list of films and games to watch or play, with add, remove and mark-as-done actions. */
export function WatchlistPage() {
  const { snapshot, currentMemberId, addToWatchlist, setWatchStatus, removeFromWatchlist } = useCatalog()
  const rows = buildWatchlistRows(snapshot.works, snapshot.watchlist, currentMemberId)
  const available = worksNotInList(snapshot.works, snapshot.watchlist, currentMemberId)
  const [pickedId, setPickedId] = useState('')

  function handleAdd() {
    if (!pickedId) return
    addToWatchlist(pickedId)
    setPickedId('')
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

      <section className="panel" aria-labelledby="add-title">
        <h2 id="add-title">Adicionar à lista</h2>
        <div className="inline-form">
          <label className="field">
            <span>Obra do catálogo</span>
            <select value={pickedId} onChange={(event) => setPickedId(event.target.value)}>
              <option value="">Escolha uma obra</option>
              {available.map((work) => (
                <option key={work.id} value={work.id}>
                  {work.title}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="button button--primary" onClick={handleAdd} disabled={!pickedId}>
            Adicionar
          </button>
        </div>
      </section>

      <section className="panel" aria-labelledby="list-title">
        <h2 id="list-title">Sua lista</h2>
        {rows.length === 0 ? (
          <p className="empty">Sua lista está vazia.</p>
        ) : (
          <ul className="watchlist">
            {rows.map(({ entry, work }) => (
              <li
                key={entry.id}
                className={entry.status === 'done' ? 'watchlist__item watchlist__item--done' : 'watchlist__item'}
              >
                <Link to={`/works/${work.id}`}>{work.title}</Link>
                <span className="muted">{work.kind === 'movie' ? 'Filme' : 'Jogo'}</span>
                <span className="tag">{entry.status === 'done' ? 'Concluída' : 'Quero assistir/jogar'}</span>
                <div className="watchlist__actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => setWatchStatus(entry.id, entry.status === 'done' ? 'want' : 'done')}
                  >
                    {entry.status === 'done' ? 'Marcar como pendente' : 'Marcar como concluída'}
                  </button>
                  <button type="button" className="button button--danger" onClick={() => removeFromWatchlist(entry.id)}>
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
