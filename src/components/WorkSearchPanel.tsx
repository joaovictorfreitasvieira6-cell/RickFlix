import { useState, type FormEvent } from 'react'
import type { WorkKind } from '../domain/types'
import type { ExternalWorkResult } from '../domain/externalWork'
import { isAlreadyImported } from '../domain/externalWork'
import type { Work } from '../domain/types'
import { WorkSearchError } from '../search/WorkSearchProvider'
import { useWorkSearch } from '../search/useWorkSearch'
import { WorkCover } from './WorkCover'

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; results: ExternalWorkResult[] }
  | { status: 'error'; message: string }

interface WorkSearchPanelProps {
  works: Work[]
  onImport: (result: ExternalWorkResult) => void
}

export const EMPTY_RESULTS_MESSAGE = 'Nenhum resultado. Tente outro título ou cadastre manualmente.'
const GENERIC_ERROR = 'Não foi possível buscar agora. Cadastre manualmente.'

/** Search TMDB (films) or RAWG (games) through the backend, then import a result into the catalog. */
export function WorkSearchPanel({ works, onImport }: WorkSearchPanelProps) {
  const provider = useWorkSearch()
  const [kind, setKind] = useState<WorkKind>('movie')
  const [query, setQuery] = useState('')
  const [state, setState] = useState<SearchState>({ status: 'idle' })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!query.trim()) return
    setState({ status: 'loading' })
    try {
      const results = await provider.search(kind, query)
      setState({ status: 'done', results })
    } catch (caught) {
      const message = caught instanceof WorkSearchError ? caught.message : GENERIC_ERROR
      setState({ status: 'error', message })
    }
  }

  return (
    <section className="panel work-search" aria-labelledby="search-title">
      <h2 id="search-title">Buscar e importar</h2>
      <form className="work-search__form" onSubmit={handleSubmit} aria-label="Buscar obra">
        <label className="field">
          <span>Tipo</span>
          <select value={kind} onChange={(event) => setKind(event.target.value as WorkKind)}>
            <option value="movie">Filme</option>
            <option value="game">Jogo</option>
          </select>
        </label>
        <label className="field work-search__query">
          <span>Buscar por título</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: Interestelar" />
        </label>
        <button type="submit" className="button button--primary" disabled={state.status === 'loading'}>
          {state.status === 'loading' ? 'Buscando…' : 'Buscar'}
        </button>
      </form>

      {state.status === 'loading' && (
        <p className="muted" role="status">
          Buscando resultados…
        </p>
      )}
      {state.status === 'error' && (
        <p className="form__error" role="alert">
          {state.message}
        </p>
      )}
      {state.status === 'done' && state.results.length === 0 && <p className="empty">{EMPTY_RESULTS_MESSAGE}</p>}
      {state.status === 'done' && state.results.length > 0 && (
        <ul className="search-results">
          {state.results.map((result) => {
            const already = isAlreadyImported(works, result)
            return (
              <li key={`${result.source}:${result.externalId}`} className="search-results__item">
                <WorkCover
                  work={{
                    id: result.externalId,
                    kind: result.kind,
                    title: result.title,
                    year: result.year,
                    genres: result.genres,
                    synopsis: result.synopsis,
                    coverUrl: result.coverUrl,
                    createdBy: '',
                  }}
                />
                <div className="search-results__body">
                  <strong>{result.title}</strong>
                  <span className="muted">
                    {result.year ?? 'Ano desconhecido'} · {result.kind === 'movie' ? 'Filme' : 'Jogo'}
                  </span>
                  {already ? (
                    <span className="badge">Já no catálogo</span>
                  ) : (
                    <button type="button" className="button" onClick={() => onImport(result)}>
                      Importar
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <footer className="search-credits muted">
        Dados de filmes por TMDB. Dados de jogos por{' '}
        <a href="https://rawg.io" target="_blank" rel="noreferrer">
          RAWG
        </a>
        .
      </footer>
    </section>
  )
}
