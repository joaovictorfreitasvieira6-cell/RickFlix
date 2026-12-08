import { useState, type FormEvent } from 'react'
import type { WorkKind } from '../domain/types'
import { parseGenres, validateWorkDraft, type WorkDraft } from '../domain/validation'
import { MAX_COVER_URL_LENGTH } from '../domain/cover'
import { ALLOW_LOCAL_HTTP } from '../config'
import { ImageUploadField } from './ImageUploadField'

interface WorkFormProps {
  currentYear: number
  onSubmit: (draft: WorkDraft) => void
  /** Error from saving (for example, the browser storage is full). */
  submitError?: string | null
}

export const COVER_MAX_SIDE = 600

/** Form to add a film or game to the shared catalog, with the cover as a picture upload or a URL. */
export function WorkForm({ currentYear, onSubmit, submitError = null }: WorkFormProps) {
  const [kind, setKind] = useState<WorkKind>('movie')
  const [title, setTitle] = useState('')
  const [year, setYear] = useState(currentYear)
  const [genresText, setGenresText] = useState('')
  const [synopsis, setSynopsis] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const draft: WorkDraft = {
      kind,
      title: title.trim(),
      year: Number(year),
      genres: parseGenres(genresText),
      synopsis: synopsis.trim(),
      coverUrl: coverUrl.trim(),
    }
    const problem = validateWorkDraft(draft, currentYear, ALLOW_LOCAL_HTTP)
    setError(problem)
    if (problem) return
    onSubmit(draft)
  }

  return (
    <form className="form" onSubmit={handleSubmit} aria-label="Cadastrar obra">
      <label className="field">
        <span>Tipo</span>
        <select value={kind} onChange={(event) => setKind(event.target.value as WorkKind)}>
          <option value="movie">Filme</option>
          <option value="game">Jogo</option>
        </select>
      </label>
      <label className="field">
        <span>Título</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} required />
      </label>
      <label className="field">
        <span>Ano</span>
        <input type="number" value={year} onChange={(event) => setYear(Number(event.target.value))} />
      </label>
      <label className="field">
        <span>Gêneros (separados por vírgula)</span>
        <input value={genresText} onChange={(event) => setGenresText(event.target.value)} />
      </label>
      <label className="field field--wide">
        <span>Sinopse</span>
        <textarea value={synopsis} onChange={(event) => setSynopsis(event.target.value)} rows={3} />
      </label>
      <div className="field field--wide cover-picker">
        <ImageUploadField
          label={kind === 'movie' ? 'Capa do filme' : 'Capa do jogo'}
          value={coverUrl}
          maxSide={COVER_MAX_SIDE}
          onChange={setCoverUrl}
        />
        <label className="field">
          <span>Ou cole o endereço (URL) da imagem</span>
          <input
            type="url"
            value={coverUrl.startsWith('data:') ? '' : coverUrl}
            maxLength={MAX_COVER_URL_LENGTH}
            onChange={(event) => setCoverUrl(event.target.value)}
            placeholder="https://..."
          />
        </label>
      </div>
      {(error || submitError) && (
        <p className="form__error field--wide" role="alert">
          {error ?? submitError}
        </p>
      )}
      <button type="submit" className="button button--primary">
        Cadastrar
      </button>
    </form>
  )
}
