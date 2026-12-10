import { useState, type FormEvent } from 'react'
import { StarRating } from './StarRating'
import { REVIEW_TEXT_MAX_LENGTH, validateReview } from '../domain/validation'

interface ReviewFormProps {
  initialRating?: number
  initialText?: string
  /** May save asynchronously; a rejection is shown in the form. */
  onSubmit: (rating: number, text: string) => void | Promise<void>
}

/** Form to rate a work (1 to 5 stars) and write an optional review. */
export function ReviewForm({ initialRating = 0, initialText = '', onSubmit }: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating)
  const [text, setText] = useState(initialText)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateReview(rating, text.trim())
    setError(problem)
    if (problem) return
    const saved = onSubmit(rating, text.trim())
    if (!saved) return
    setSaving(true)
    saved
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Não foi possível salvar.'))
      .finally(() => setSaving(false))
  }

  return (
    <form className="form form--stack" onSubmit={handleSubmit} aria-label="Avaliar obra">
      <StarRating value={rating} onChange={setRating} label="Sua nota" />
      <label className="field">
        <span>Resenha (opcional)</span>
        <textarea
          name="review-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={4}
          maxLength={REVIEW_TEXT_MAX_LENGTH + 100}
        />
      </label>
      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button button--primary" disabled={saving}>
        Salvar avaliação
      </button>
    </form>
  )
}
