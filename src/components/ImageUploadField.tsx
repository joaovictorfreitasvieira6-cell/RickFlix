import { useId, useState, type ChangeEvent } from 'react'
import { readImageAsDataUrl } from './imageFile'

interface ImageUploadFieldProps {
  label: string
  value: string
  /** Longest side in pixels after scaling. */
  maxSide: number
  /** Shape of the preview, used to show the image the way it will appear. */
  shape?: 'portrait' | 'banner' | 'round'
  onChange: (dataUrl: string) => void
}

/** File picker for an image with a live preview, a remove button and a clear error message. */
export function ImageUploadField({ label, value, maxSide, shape = 'portrait', onChange }: ImageUploadFieldProps) {
  const inputId = useId()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const dataUrl = await readImageAsDataUrl(file, maxSide)
      setError(null)
      onChange(dataUrl)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Não foi possível usar esta imagem.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`image-field image-field--${shape}`}>
      <span className="field__label">{label}</span>
      <div className="image-field__preview" aria-hidden="true">
        {value ? <img src={value} alt="" /> : <span className="muted">Sem imagem</span>}
      </div>
      <div className="image-field__actions">
        <label className="button" htmlFor={inputId}>
          {busy ? 'Carregando…' : value ? 'Trocar imagem' : 'Escolher imagem'}
        </label>
        <input
          id={inputId}
          className="visually-hidden"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFile}
          disabled={busy}
        />
        {value && (
          <button type="button" className="button button--danger" onClick={() => onChange('')}>
            Remover
          </button>
        )}
      </div>
      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
