import { NavLink, Outlet } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { SessionBox } from './SessionBox'

const MENU = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/explore', label: 'Explorar' },
  { to: '/works/new', label: 'Cadastrar obra' },
  { to: '/profile', label: 'Perfil' },
  { to: '/my-list', label: 'Minha Dimensão' },
]

/** Fixed sidebar with the menu, and the page content on the right. Layout follows the reference. */
export function AppShell() {
  const { storageError } = useCatalog()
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
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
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
