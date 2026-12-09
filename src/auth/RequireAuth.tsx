import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from './useSession'

/** Shows the page only to signed-in members. While the session is checked, shows a short status line. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useSession()
  const location = useLocation()
  if (status === 'checking')
    return (
      <p className="auth-status" role="status">
        Verificando sua sessão…
      </p>
    )
  if (status === 'server-off') {
    return (
      <div className="auth-page">
        <section className="auth-card">
          <h1>Servidor indisponível</h1>
          <p className="muted">
            Não foi possível falar com o servidor do grupo. Verifique se ele está ligado e recarregue a página.
          </p>
        </section>
      </div>
    )
  }
  if (status === 'signed-out') return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  return <>{children}</>
}
