import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCatalog } from '../state/useCatalog'
import { WorkForm } from '../components/WorkForm'
import { WorkSearchPanel } from '../components/WorkSearchPanel'
import type { WorkDraft } from '../domain/validation'
import type { ExternalWorkResult } from '../domain/externalWork'
import { isAlreadyImported, toWorkDraft } from '../domain/externalWork'

/** Page to add a film or game: search and import from external catalogs, or fill the form by hand. */
export function AddWorkPage() {
  const { snapshot, addWork, importWork } = useCatalog()
  const navigate = useNavigate()
  const [currentYear] = useState(() => new Date().getFullYear())
  const [notice, setNotice] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  function handleSubmit(draft: WorkDraft) {
    try {
      const created = addWork(draft)
      navigate(`/works/${created.id}`)
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : 'Não foi possível salvar.')
    }
  }

  function handleImport(result: ExternalWorkResult) {
    if (isAlreadyImported(snapshot.works, result)) {
      setNotice('Essa obra já está no catálogo.')
      return
    }
    const created = importWork(toWorkDraft(result))
    navigate(`/works/${created.id}`)
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1>Cadastrar obra</h1>
        <p className="muted">Busque para importar com capa e dados, ou preencha o formulário.</p>
      </header>
      {notice && (
        <p className="msg" role="status">
          {notice}
        </p>
      )}
      <WorkSearchPanel works={snapshot.works} onImport={handleImport} />
      <section className="panel">
        <h2>Cadastrar manualmente</h2>
        <WorkForm currentYear={currentYear} onSubmit={handleSubmit} submitError={saveError} />
      </section>
    </div>
  )
}
