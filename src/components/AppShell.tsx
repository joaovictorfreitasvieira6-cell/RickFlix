import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { SessionBox } from './SessionBox'
import { NavIcon } from './NavIcon'
import { TmdbCredit } from './TmdbCredit'
import { useTheme } from '../theme/useTheme'
import { THEMES, THEME_LABELS } from '../theme/theme'

const MENU = [
  { to: '/', label: 'Painel', end: true, icon: 'home' as const },
  { to: '/explore', label: 'Explorar', icon: 'search' as const },
  { to: '/profile', label: 'Perfil', icon: 'user' as const },
  { to: '/my-list', label: 'Minha Dimensão', icon: 'bookmark' as const },
]

/**
 * Desktop: fixed sidebar with the menu, colour mode and account.
 * Phone: a top bar with the name, a bottom bar with icons, and the colour mode and account in a panel opened from "Conta".
 */
export function AppShell() {
  const { storageError } = useCatalog()
  const [theme, setTheme] = useTheme()
  const [accountOpen, setAccountOpen] = useState(false)
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand__portal" aria-hidden="true" />
          <span>RickFlix</span>
        </div>
      </header>
      <aside className={accountOpen ? 'sidebar sidebar--account-open' : 'sidebar'} aria-label="Menu principal">
        <div className="brand sidebar__brand">
          <span className="brand__portal" aria-hidden="true" />
          <span>RickFlix</span>
        </div>
        <nav>
          <ul className="sidebar__menu">
            {MENU.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive ? 'nav-link nav-link--active' : 'nav-link')}
                  onClick={() => setAccountOpen(false)}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
            <li className="sidebar__account-toggle-item">
              <button
                type="button"
                className="nav-link sidebar__account-toggle"
                aria-expanded={accountOpen}
                aria-controls="account-panel"
                onClick={() => setAccountOpen((open) => !open)}
              >
                <NavIcon name="sliders" />
                <span>Conta</span>
              </button>
            </li>
          </ul>
        </nav>
        <div id="account-panel" className="sidebar__account">
          <div className="theme-switch" role="group" aria-label="Modo de cor">
            {THEMES.map((mode) => (
              <button
                key={mode}
                type="button"
                className="theme-switch__option"
                aria-pressed={theme === mode}
                onClick={() => setTheme(mode)}
              >
                {THEME_LABELS[mode]}
              </button>
            ))}
          </div>
          <SessionBox />
        </div>
        <p className="sidebar__footer muted">
          Notas de filmes, séries e jogos ficam no servidor do grupo. O perfil ainda é deste navegador.
        </p>
      </aside>
      <main className="content">
        {storageError && (
          <p className="msg msg--error" role="alert">
            {storageError}
          </p>
        )}
        <Outlet />
        <TmdbCredit />
      </main>
    </div>
  )
}
