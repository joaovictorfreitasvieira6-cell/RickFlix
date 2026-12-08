import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { LocalCatalogRepository } from '../services/repository'
import { SEED_DATA } from '../data/seed'
import { SearchProvider } from './SearchContext'
import { FakeWorkSearchProvider } from './FakeWorkSearchProvider'
import { WorkSearchPanel } from '../components/WorkSearchPanel'
import { WorkSearchError, type WorkSearchProvider } from './WorkSearchProvider'
import type { WorkKind } from '../domain/types'
import type { ExternalWorkResult } from '../domain/externalWork'
import { SignedIn } from '../test/signedInClient'

class MemoryStorage {
  private data = new Map<string, string>()
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

function renderApp(storage: MemoryStorage, provider: WorkSearchProvider = new FakeWorkSearchProvider()) {
  window.history.pushState({}, '', '/works/new')
  const repository = new LocalCatalogRepository(storage, SEED_DATA)
  return render(
    <SignedIn>
      <SearchProvider provider={provider}>
        <App repository={repository} />
      </SearchProvider>
      ,
    </SignedIn>,
  )
}

beforeEach(() => {
  window.history.pushState({}, '', '/')
})

describe('search and import flow', () => {
  it('finds a film, imports it and opens its page', async () => {
    renderApp(new MemoryStorage())
    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('Ex.: Interestelar'), 'matrix')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    const item = (await screen.findByText('Matrix de Teste')).closest('li') as HTMLElement
    await user.click(within(item).getByRole('button', { name: 'Importar' }))
    expect(await screen.findByRole('heading', { name: 'Matrix de Teste' })).toBeInTheDocument()
  })

  it('does not import the same work twice: the second search shows "Já no catálogo"', async () => {
    const storage = new MemoryStorage()
    const first = renderApp(storage)
    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('Ex.: Interestelar'), 'matrix')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    const item = (await screen.findByText('Matrix de Teste')).closest('li') as HTMLElement
    await user.click(within(item).getByRole('button', { name: 'Importar' }))
    await screen.findByRole('heading', { name: 'Matrix de Teste' })
    first.unmount()

    renderApp(storage)
    const again = userEvent.setup()
    await again.type(screen.getByPlaceholderText('Ex.: Interestelar'), 'matrix')
    await again.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('Já no catálogo')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Importar' })).not.toBeInTheDocument()
  })

  it('shows the credits with the required attribution', () => {
    renderApp(new MemoryStorage())
    expect(screen.getByText(/Dados de filmes por TMDB/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'RAWG' })).toHaveAttribute('href', 'https://rawg.io')
  })
})

describe('WorkSearchPanel states', () => {
  function panel(provider: WorkSearchProvider, onImport: (result: ExternalWorkResult) => void = () => {}) {
    return render(
      <SignedIn>
        <SearchProvider provider={provider}>
          <WorkSearchPanel works={[]} onImport={onImport} />
        </SearchProvider>
        ,
      </SignedIn>,
    )
  }

  it('shows the empty message when nothing matches', async () => {
    panel(new FakeWorkSearchProvider([]))
    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('Ex.: Interestelar'), 'nada')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText(/Nenhum resultado/)).toBeInTheDocument()
  })

  it('shows the error message when the backend fails', async () => {
    const failing: WorkSearchProvider = {
      search: async (_kind: WorkKind, _query: string) => {
        throw new WorkSearchError('A busca falhou (erro 500).')
      },
    }
    panel(failing)
    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('Ex.: Interestelar'), 'x')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('A busca falhou (erro 500).')
  })

  it('does not search for an empty query', async () => {
    let calls = 0
    const counting: WorkSearchProvider = {
      search: async () => {
        calls += 1
        return []
      },
    }
    panel(counting)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(calls).toBe(0)
  })

  it('reports the chosen result to the caller on import', async () => {
    const imported: string[] = []
    panel(new FakeWorkSearchProvider(), (result) => imported.push(result.externalId))
    const user = userEvent.setup()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tipo' }), 'game')
    await user.type(screen.getByPlaceholderText('Ex.: Interestelar'), 'jogo')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    await user.click(await screen.findByRole('button', { name: 'Importar' }))
    expect(imported).toEqual(['3498'])
  })
})
