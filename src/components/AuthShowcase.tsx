import { EngravingCover } from './EngravingCover'
import type { Work } from '../domain/types'

/** Invented covers, only for decoration. */
const DECORATION: Work[] = ['Portal', 'Dimensão', 'Órbita', 'Cidadela'].map((title, index) => ({
  id: `decoration-${index}`,
  kind: index % 2 ? 'series' : 'movie',
  title,
  year: null,
  genres: [],
  synopsis: '',
  coverUrl: '',
  createdBy: '',
}))

/** Decorative identity for the sign-in and sign-up screens: the portal and a fan of engraved covers. Hidden from assistive tech. */
export function AuthShowcase() {
  return (
    <div className="auth-showcase" aria-hidden="true">
      <span className="auth-showcase__portal" />
      <ul className="auth-showcase__covers">
        {DECORATION.map((work, index) => (
          <li key={work.id} className={`auth-showcase__cover auth-showcase__cover--${index}`}>
            <EngravingCover work={work} />
          </li>
        ))}
      </ul>
      <p className="auth-showcase__tagline">Filmes e séries do grupo, avaliados em um só lugar.</p>
    </div>
  )
}
