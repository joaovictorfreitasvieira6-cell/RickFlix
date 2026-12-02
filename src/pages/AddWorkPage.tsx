import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { WorkForm } from '../components/WorkForm'
import type { WorkDraft } from '../domain/validation'

/** Page to add a film or game to the shared catalog, then open its page. */
export function AddWorkPage() {
  const { addWork } = useCatalog()
  const navigate = useNavigate()
  const [currentYear] = useState(() => new Date().getFullYear())

  function handleSubmit(draft: WorkDraft) {
    const created = addWork(draft)
    navigate(`/works/${created.id}`)
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1>Cadastrar obra</h1>
        <p className="muted">Inclua um filme ou jogo no catálogo do grupo.</p>
      </header>
      <section className="panel">
        <WorkForm currentYear={currentYear} onSubmit={handleSubmit} />
      </section>
    </div>
  )
}
