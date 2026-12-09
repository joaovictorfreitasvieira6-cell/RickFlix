import { Link } from 'react-router-dom'

/** Shown inside the app for an address that does not exist. Keeps the menu, so the visitor is never stranded. */
export function NotFoundPage() {
  return (
    <div className="page not-found">
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1>Página não encontrada</h1>
      <p className="muted">O endereço que você abriu não existe ou foi movido.</p>
      <div className="page-actions">
        <Link to="/" className="button button--primary">
          Ir para o painel
        </Link>
        <Link to="/explore" className="button">
          Explorar obras
        </Link>
      </div>
    </div>
  )
}
