import { SEED_DATA } from '../data/seed'
import { EngravingCover } from './EngravingCover'

/** Decorative identity for the sign-in and sign-up screens: the portal and a fan of engraved covers. Hidden from assistive tech. */
export function AuthShowcase() {
  const works = SEED_DATA.works.slice(0, 4)
  return (
    <div className="auth-showcase" aria-hidden="true">
      <span className="auth-showcase__portal" />
      <ul className="auth-showcase__covers">
        {works.map((work, index) => (
          <li key={work.id} className={`auth-showcase__cover auth-showcase__cover--${index}`}>
            <EngravingCover work={work} />
          </li>
        ))}
      </ul>
      <p className="auth-showcase__tagline">Filmes e jogos do grupo, avaliados em um só lugar.</p>
    </div>
  )
}
