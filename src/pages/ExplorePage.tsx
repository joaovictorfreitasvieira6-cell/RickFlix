import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LoadError } from '../components/LoadError'
import { PosterGrid } from '../components/PosterGrid'
import type { ExternalWorkResult } from '../domain/externalWork'
import type { WorkKind } from '../domain/types'
import { useWorkSearch } from '../search/useWorkSearch'
import { GENRES } from '../titles/genres'
import type { BrowseList, BrowsePage } from '../titles/TitlesApi'
import { useTitlesApi } from '../titles/titlesStore'
import { messageOf, useLoad } from '../titles/useLoad'

const TABS: Array<{ kind: WorkKind; label: string }> = [
  { kind: 'movie', label: 'Filmes' },
  { kind: 'series', label: 'Séries' },
  { kind: 'game', label: 'Jogos' },
]

const SEARCH_LABELS: Record<WorkKind, string> = { movie: 'Buscar filme', series: 'Buscar série', game: 'Buscar jogo' }

const LISTS: Record<BrowseList, string> = {
  trending: 'Em alta',
  popular: 'Populares',
  top_rated: 'Mais bem avaliados',
}

/** TMDB has no "trending" inside a category; RAWG does. */
const GENRE_LISTS: BrowseList[] = ['popular', 'top_rated']

const MIN_QUERY = 2

/** Films, series and games straight from TMDB and RAWG. Tab, category, list and search stay in the address, so "back" returns to them. */
export function ExplorePage() {
  const [params, setParams] = useSearchParams()
  const kind: WorkKind = TABS.find((tab) => tab.kind === params.get('tipo'))?.kind ?? 'movie'
  const requested = params.get('lista') ?? ''
  const genre = GENRES[kind].find((item) => String(item.id) === params.get('genero'))?.id
  const lists = genre === undefined || kind === 'game' ? (Object.keys(LISTS) as BrowseList[]) : GENRE_LISTS
  const list = lists.find((value) => value === requested) ?? lists[0]
  const query = (params.get('busca') ?? '').trim()
  const [typed, setTyped] = useState(query)

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    setParams(next, { replace: true })
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    update({ busca: typed.trim().length >= MIN_QUERY ? typed.trim() : '' })
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1>Explorar</h1>
        <p className="muted">Escolha uma capa para avaliar ou guardar na sua lista.</p>
      </header>

      <form className="explore-search" onSubmit={handleSearch} role="search">
        <label className="search-box">
          <span className="visually-hidden">Buscar por título</span>
          <input
            type="search"
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value)
              if (!event.target.value) update({ busca: '' })
            }}
            placeholder={SEARCH_LABELS[kind]}
          />
        </label>
        <button type="submit" className="button button--primary">
          Buscar
        </button>
      </form>

      <div className="explore-controls">
        <div className="member-picker" role="group" aria-label="Tipo">
          {TABS.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              className={tab.kind === kind ? 'chip chip--active' : 'chip'}
              aria-pressed={tab.kind === kind}
              onClick={() => {
                // The category stays only if the other type has it too.
                const kept = GENRES[tab.kind].some((item) => item.id === genre)
                update({ tipo: tab.kind, genero: kept ? String(genre) : '' })
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {!query && (
          <label className="field">
            <span className="visually-hidden">Lista</span>
            <select value={list} onChange={(event) => update({ lista: event.target.value })}>
              {lists.map((value) => (
                <option key={value} value={value}>
                  {LISTS[value]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {!query && (
        <div className="member-picker genre-chips" role="group" aria-label="Gênero">
          {[{ id: undefined, label: 'Todos' }, ...GENRES[kind]].map((item) => (
            <button
              key={item.label}
              type="button"
              className={item.id === genre ? 'chip chip--active' : 'chip'}
              aria-pressed={item.id === genre}
              onClick={() => update({ genero: item.id === undefined ? '' : String(item.id) })}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {query ? (
        <SearchResults key={`${kind}:${query}`} kind={kind} query={query} />
      ) : (
        <BrowseResults key={`${kind}:${list}:${genre}`} kind={kind} list={list} genre={genre} />
      )}
    </div>
  )
}

function SearchResults({ kind, query }: { kind: WorkKind; query: string }) {
  const search = useWorkSearch()
  const { data, error, loading, reload } = useLoad(() => search.search(kind, query))

  if (error) return <LoadError message={error} onRetry={reload} />
  if (loading || !data) return <p role="status">Buscando…</p>
  if (data.length === 0) return <p className="empty">Nada encontrado para “{query}”.</p>
  return <PosterGrid results={data} />
}

function BrowseResults({ kind, list, genre }: { kind: WorkKind; list: BrowseList; genre?: number | string }) {
  const api = useTitlesApi()
  const first = useLoad(() => api.browse(kind, list, 1, genre))
  const [more, setMore] = useState<BrowsePage[]>([])
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)

  if (first.error) return <LoadError message={first.error} onRetry={first.reload} />
  if (!first.data) return <p role="status">Carregando…</p>

  const pages = [first.data, ...more]
  const last = pages[pages.length - 1]
  const results = unique(pages.flatMap((page) => page.results))
  if (results.length === 0) return <p className="empty">Nada nesta lista agora.</p>

  async function loadMore() {
    setLoadingMore(true)
    setMoreError(null)
    try {
      const next = await api.browse(kind, list, last.page + 1, genre)
      setMore((current) => [...current, next])
    } catch (caught) {
      setMoreError(messageOf(caught))
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <>
      <PosterGrid results={results} />
      {moreError && (
        <p className="form__error" role="alert">
          {moreError}
        </p>
      )}
      {last.page < last.totalPages && (
        <button type="button" className="button explore-more" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Carregando…' : 'Carregar mais'}
        </button>
      )}
    </>
  )
}

/** TMDB lists move while you page through them, so the same title can come twice. */
function unique(results: ExternalWorkResult[]): ExternalWorkResult[] {
  return [...new Map(results.map((result) => [result.externalId, result])).values()]
}
