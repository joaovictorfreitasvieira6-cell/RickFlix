import { useMemo, useState } from 'react'
import { useCatalog } from '../state/useCatalog'
import {
  DEFAULT_FILTER,
  listGenres,
  listYears,
  queryCatalog,
  type CatalogFilter,
  type SortOrder,
} from '../domain/filters'
import { averageForWork } from '../domain/stats'
import { WorkCard } from '../components/WorkCard'
import type { WorkKind } from '../domain/types'
import { searchWorks } from '../domain/search'

const SORT_LABELS: Record<SortOrder, string> = {
  'rating-desc': 'Maior nota',
  'rating-asc': 'Menor nota',
  'year-desc': 'Mais recentes',
  'title-asc': 'Título (A-Z)',
}

/** Catalog with filters for kind, genre and year, and sorting by rating. */
export function ExplorePage() {
  const { snapshot } = useCatalog()
  const [filter, setFilter] = useState<CatalogFilter>(DEFAULT_FILTER)
  const [query, setQuery] = useState('')

  const genres = useMemo(() => listGenres(snapshot.works), [snapshot.works])
  const years = useMemo(() => listYears(snapshot.works), [snapshot.works])
  const results = useMemo(
    () => searchWorks(queryCatalog(snapshot.works, snapshot.reviews, filter), query),
    [snapshot.works, snapshot.reviews, filter, query],
  )

  function update<K extends keyof CatalogFilter>(key: K, value: CatalogFilter[K]) {
    setFilter((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1>Explorar</h1>
        <p className="muted">
          {results.length} de {snapshot.works.length} obras
        </p>
      </header>

      <label className="search-box">
        <span className="visually-hidden">Buscar por título, gênero ou sinopse</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.3-4.3" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por título, gênero ou sinopse"
        />
      </label>
      <form className="filters" aria-label="Filtros do catálogo" onSubmit={(event) => event.preventDefault()}>
        <label className="field">
          <span>Tipo</span>
          <select value={filter.kind} onChange={(event) => update('kind', event.target.value as WorkKind | 'all')}>
            <option value="all">Todos</option>
            <option value="movie">Filmes</option>
            <option value="game">Jogos</option>
          </select>
        </label>
        <label className="field">
          <span>Gênero</span>
          <select value={filter.genre} onChange={(event) => update('genre', event.target.value)}>
            <option value="all">Todos</option>
            {genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Ano</span>
          <select
            value={String(filter.year)}
            onChange={(event) => update('year', event.target.value === 'all' ? 'all' : Number(event.target.value))}
          >
            <option value="all">Todos</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Ordenar por</span>
          <select value={filter.sort} onChange={(event) => update('sort', event.target.value as SortOrder)}>
            {(Object.keys(SORT_LABELS) as SortOrder[]).map((order) => (
              <option key={order} value={order}>
                {SORT_LABELS[order]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button" onClick={() => setFilter(DEFAULT_FILTER)}>
          Limpar filtros
        </button>
      </form>

      {results.length === 0 ? (
        <p className="empty">Nenhuma obra com esses filtros.</p>
      ) : (
        <ul className="card-grid">
          {results.map((work) => (
            <li key={work.id}>
              <WorkCard work={work} averageRating={averageForWork(snapshot.reviews, work.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
