import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { FakeWorkSearchProvider } from '../search/FakeWorkSearchProvider'
import { SearchProvider } from '../search/SearchContext'
import { LocalCatalogRepository } from '../services/repository'
import { EMPTY_CATALOG } from '../services/sampleData'
import { FakeTitlesApi } from '../test/fakeTitlesApi'
import { SignedIn } from '../test/signedInClient'
import { TitlesContext } from '../titles/titlesStore'

function open(path: string, api = new FakeTitlesApi()) {
  window.history.pushState({}, '', path)
  const storage = new Map<string, string>()
  const repository = new LocalCatalogRepository(
    { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => void storage.set(key, value) },
    EMPTY_CATALOG,
  )
  render(
    <SignedIn>
      <TitlesContext.Provider value={api}>
        <SearchProvider provider={new FakeWorkSearchProvider()}>
          <App repository={repository} />
        </SearchProvider>
      </TitlesContext.Provider>
    </SignedIn>,
  )
  return { api, user: userEvent.setup() }
}

beforeEach(() => window.history.pushState({}, '', '/'))
afterEach(() => vi.unstubAllGlobals())

const shelf = (name: string) => screen.getByRole('region', { name })

describe('Painel by category', () => {
  it('has a shelf per category that links to Explorar already filtered', async () => {
    const { api, user } = open('/')
    const more = await screen.findByRole('link', { name: 'Ver todos: Filmes de terror' })
    expect(more).toHaveAttribute('href', '/explore?genero=27')
    expect(await screen.findByRole('link', { name: 'Ver todos: Séries de mistério' })).toHaveAttribute(
      'href',
      '/explore?tipo=series&genero=9648',
    )
    expect(api.calls.filter((call) => /^browse \S+ popular 1 \d+$/.test(call))).toHaveLength(15)

    await user.click(more)
    expect(screen.getByRole('button', { name: 'Terror' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the other shelves when one fails, and retries it', async () => {
    const api = new FakeTitlesApi()
    api.failGenres.add(27)
    const { user } = open('/', api)
    const alert = await within(shelf('Filmes de terror')).findByRole('alert')
    expect(alert).toHaveTextContent('Falhou.')
    expect(await screen.findByRole('link', { name: 'Ver todos: Filmes de comédia' })).toBeInTheDocument()

    api.failGenres.clear()
    await user.click(within(shelf('Filmes de terror')).getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('link', { name: 'Ver todos: Filmes de terror' })).toBeInTheDocument()
  })

  it('asks for a category only when its shelf comes near the screen', async () => {
    const watched = new Map<Element, () => void>()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        private readonly seen: (entries: Array<{ isIntersecting: boolean }>) => void
        constructor(seen: (entries: Array<{ isIntersecting: boolean }>) => void) {
          this.seen = seen
        }
        observe(element: Element) {
          watched.set(element, () => this.seen([{ isIntersecting: true }]))
        }
        disconnect() {}
      },
    )
    const { api } = open('/')
    await screen.findByRole('link', { name: 'Ver obra' })
    expect(api.calls).toEqual(['browse movie trending 1'])

    const terror = [...watched].find(([element]) => element.textContent === 'Filmes de terror')
    act(() => terror?.[1]())
    await waitFor(() => expect(api.calls).toEqual(['browse movie trending 1', 'browse movie popular 1 27']))
  })
})

describe('Explorar by category', () => {
  it('filters by the chip and the list, and keeps both in the address', async () => {
    const { api, user } = open('/explore')
    await user.click(screen.getByRole('button', { name: 'Terror' }))
    await waitFor(() => expect(api.calls).toContain('browse movie popular 1 27'))
    expect(window.location.search).toBe('?genero=27')
    expect(screen.queryByRole('option', { name: 'Em alta' })).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Lista'), 'top_rated')
    await waitFor(() => expect(api.calls).toContain('browse movie top_rated 1 27'))
    await user.click(await screen.findByRole('button', { name: 'Carregar mais' }))
    await waitFor(() => expect(api.calls).toContain('browse movie top_rated 2 27'))

    await user.click(screen.getByRole('button', { name: 'Todos' }))
    expect(screen.getByRole('option', { name: 'Em alta' })).toBeInTheDocument()
    expect(window.location.search).toBe('?lista=top_rated')
  })

  it('drops a category the other type does not have, and keeps one it has', async () => {
    const { user } = open('/explore?genero=27')
    await user.click(screen.getByRole('button', { name: 'Séries' }))
    expect(window.location.search).toBe('?tipo=series')
    expect(screen.queryByRole('button', { name: 'Terror' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Comédia' }))
    await user.click(screen.getByRole('button', { name: 'Filmes' }))
    expect(window.location.search).toBe('?tipo=movie&genero=35')
  })
})
