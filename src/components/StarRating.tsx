interface StarRatingProps {
  value: number
  /** When provided, the stars become buttons that report the chosen rating. */
  onChange?: (rating: number) => void
  label?: string
}

const MAX_STARS = 5

/** Shows a 1 to 5 rating as stars. With onChange it is editable with buttons (keyboard accessible). */
export function StarRating({ value, onChange, label = 'Nota' }: StarRatingProps) {
  if (!onChange) {
    return (
      <span className="star-rating" role="img" aria-label={`${label}: ${value} de ${MAX_STARS}`}>
        {Array.from({ length: MAX_STARS }, (_, index) => (
          <span key={index} className={index < Math.round(value) ? 'star star--on' : 'star'} aria-hidden="true">
            ★
          </span>
        ))}
      </span>
    )
  }

  return (
    <fieldset className="star-rating star-rating--editable">
      <legend className="visually-hidden">{label}</legend>
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const rating = index + 1
        return (
          <button
            key={rating}
            type="button"
            className={rating <= value ? 'star star--on' : 'star'}
            aria-label={`${rating} estrela${rating > 1 ? 's' : ''}`}
            aria-pressed={rating === value}
            onClick={() => onChange(rating)}
          >
            ★
          </button>
        )
      })}
    </fieldset>
  )
}
