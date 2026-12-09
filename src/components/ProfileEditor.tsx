import { useState, type FormEvent } from 'react'
import type { Member, ProfilePatch, Work, WorkKind } from '../domain/types'
import { TOP_LIMIT, MAX_NAME_LENGTH, normalizeTopIds, validateDisplayName } from '../domain/profile'
import { ImageUploadField } from './ImageUploadField'

interface ProfileEditorProps {
  member: Member
  works: Work[]
  onSave: (patch: ProfilePatch) => string | null
  onCancel: () => void
}

/** Edit form for the own profile: name, picture, banner and the two ranked top lists. Returns an error string on failure. */
export function ProfileEditor({ member, works, onSave, onCancel }: ProfileEditorProps) {
  const [name, setName] = useState(member.name)
  const [avatarUrl, setAvatarUrl] = useState(member.avatarUrl ?? '')
  const [bannerUrl, setBannerUrl] = useState(member.bannerUrl ?? '')
  const [topMovieIds, setTopMovieIds] = useState(member.topMovieIds ?? [])
  const [topGameIds, setTopGameIds] = useState(member.topGameIds ?? [])
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateDisplayName(name)
    if (problem) {
      setError(problem)
      return
    }
    const failure = onSave({
      name: name.trim(),
      avatarUrl,
      bannerUrl,
      topMovieIds: normalizeTopIds(topMovieIds, works, 'movie'),
      topGameIds: normalizeTopIds(topGameIds, works, 'game'),
    })
    setError(failure)
  }

  return (
    <form className="panel profile-editor" onSubmit={handleSubmit} aria-label="Editar perfil">
      <h2>Editar perfil</h2>
      <div className="profile-editor__images">
        <ImageUploadField
          label="Foto de perfil"
          value={avatarUrl}
          maxSide={320}
          shape="round"
          onChange={setAvatarUrl}
        />
        <ImageUploadField
          label="Banner (faixa do topo)"
          value={bannerUrl}
          maxSide={1200}
          shape="banner"
          onChange={setBannerUrl}
        />
      </div>
      <label className="field">
        <span>Nome de exibição (até {MAX_NAME_LENGTH} caracteres)</span>
        <input value={name} maxLength={MAX_NAME_LENGTH + 10} onChange={(event) => setName(event.target.value)} />
      </label>
      <TopPicker
        title="Seus filmes favoritos"
        kind="movie"
        works={works}
        picks={topMovieIds}
        onChange={setTopMovieIds}
      />
      <TopPicker title="Seus jogos favoritos" kind="game" works={works} picks={topGameIds} onChange={setTopGameIds} />
      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button button--primary">
          Salvar perfil
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

interface TopPickerProps {
  title: string
  kind: WorkKind
  works: Work[]
  picks: string[]
  onChange: (ids: string[]) => void
}

/** Checklist of works of one kind. The order you tick them is the ranking; up to TOP_LIMIT. */
function TopPicker({ title, kind, works, picks, onChange }: TopPickerProps) {
  const candidates = works.filter((work) => work.kind === kind).sort((a, b) => a.title.localeCompare(b.title))
  const full = picks.length >= TOP_LIMIT

  function toggle(workId: string) {
    if (picks.includes(workId)) {
      onChange(picks.filter((id) => id !== workId))
    } else if (!full) {
      onChange([...picks, workId])
    }
  }

  return (
    <fieldset className="top-picker">
      <legend>
        {title}{' '}
        <span className="muted">
          ({picks.length}/{TOP_LIMIT}, na ordem em que marcar)
        </span>
      </legend>
      {candidates.length === 0 ? (
        <p className="empty">Nenhuma obra deste tipo no catálogo.</p>
      ) : (
        <ul className="top-picker__list">
          {candidates.map((work) => {
            const rank = picks.indexOf(work.id)
            const selected = rank >= 0
            return (
              <li key={work.id}>
                <label className="top-picker__option">
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={!selected && full}
                    onChange={() => toggle(work.id)}
                  />
                  <span>
                    {work.title} <span className="muted">({work.year ?? 'Ano desconhecido'})</span>
                  </span>
                  {selected && <span className="top-picker__rank">#{rank + 1}</span>}
                </label>
              </li>
            )
          })}
        </ul>
      )}
    </fieldset>
  )
}
