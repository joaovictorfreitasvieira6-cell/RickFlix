import { NavLink, Outlet } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { SessionBox } from './SessionBox'
import { NavIcon } from './NavIcon'
import { useTheme } from '../theme/useTheme'
import { THEMES, THEME_LABELS } from '../theme/theme'

const MENU = [
  { to: '/', label: 'Painel', end: true, icon: 'home' as const },
  { to: '/explore', label: 'Explorar', icon: 'search' as const },
  { to: '/works/new', label: 'Cadastrar obra', icon: 'plus' as const },
  { to: '/profile', label: 'Perfil', icon: 'user' as const },
  { to: '/my-list', label: 'Minha Dimensão', icon: 'bookmark' as const },
]

/** Fixed sidebar with the menu and the colour mode switch, and the page content on the right. */
export function AppShell() {
  const { storageError } = useCatalog()
  const [theme, setTheme] = useTheme()
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Menu principal">
        <div className="brand">
          <span className="brand__portal" aria-hidden="true" />
          <span>RickFlix</span>
        </div>
        <nav>
          <ul className="sidebar__menu">
            {MENU.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'nav-link nav-link--active' : 'nav-link')}>
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="theme-switch" role="group" aria-label="Modo de cor">
          {THEMES.map((mode) => (
            <button key={mode} type="button" className="theme-switch__option" aria-pressed={theme === mode} onClick={() => setTheme(mode)}>
              {THEME_LABELS[mode]}
            </button>
          ))}
        </div>
        <SessionBox />
        <p className="sidebar__footer muted">Catálogo e resenhas ficam neste navegador por enquanto (próxima etapa: servidor).</p>
      </aside>
      <main className="content">
        {storageError && <p className="msg msg--error" role="alert">{storageError}</p>}
        <Outlet />
      </main>
    </div>
  )
}
