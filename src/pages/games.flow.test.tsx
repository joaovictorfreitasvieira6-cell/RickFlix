import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { FakeWorkSearchProvider } from '../search/FakeWorkSearchProvider'
import { SearchProvider } from '../search/SearchContext'
import { LocalCatalogRepository } from '../services/repository'
import { EMPTY_CATALOG } from '../services/sampleData'
import { FakeTitlesApi, result } from '../test/fakeTitlesApi'
import { SignedIn } from '../test/signedInClient'
import { TitlesContext } from '../titles/titlesStore'

const game = { ...result('game', '22511', 'Jogo Aberto'), platforms: ['PC', 'Nintendo Switch'] }

function open(path: string, api = new FakeTitlesApi([game])) {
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
  return { api, repository, user: userEvent.setup() }
}

beforeEach(() => window.history.pushState({}, '', '/'))

describe('Explorar > Jogos', () => {
  it('has its tab, lists and categories, with the category in the address', async () => {
    const { api, user } = open('/explore')
    await user.click(screen.getByRole('button', { name: 'Jogos' }))
    await user.click(screen.getByRole('button', { name: 'RPG' }))
    expect(window.location.search).toBe('?tipo=game&genero=role-playing-games-rpg')
    await waitFor(() => expect(api.calls).toContain('browse game trending 1 role-playing-games-rpg'))
    // RAWG can filter every list by category, unlike TMDB.
    expect(screen.getByRole('option', { name: 'Em alta' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', 'Buscar jogo')
    expect(await screen.findByRole('link', { name: /Jogo Aberto/ })).toHaveAttribute('href', '/titles/game/22511')
  })
})

describe('game page', () => {
  it('shows platforms and saves the rating and "Quero jogar" on the server', async () => {
    const { api, repository, user } = open('/titles/game/22511')
    expect(await screen.findByText('Plataformas: PC, Nintendo Switch')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '5 estrelas' }))
    await user.click(screen.getByRole('button', { name: 'Salvar avaliação' }))
    await user.click(await screen.findByRole('button', { name: 'Quero jogar' }))
    expect(await screen.findByRole('button', { name: 'Já está na sua lista' })).toBeDisabled()
    expect(api.catalog.reviews).toMatchObject([{ rating: 5 }])
    expect(repository.load().works).toMatchObject([{ kind: 'game', source: 'rawg', externalId: '22511' }])

    await user.click(screen.getByRole('link', { name: 'Minha Dimensão' }))
    expect(screen.getByRole('img', { name: 'Capa de Jogo Aberto', hidden: true })).toHaveAttribute('src', game.coverUrl)
    expect(screen.getByText('Quero jogar')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remover' }))
    await waitFor(() => expect(repository.load().watchlist).toEqual([]))
    expect(api.watch.size).toBe(0)
  })
})

describe('Painel with games', () => {
  it('has the games shelves and credits RAWG with a link', async () => {
    open('/')
    expect(await screen.findByRole('link', { name: 'Ver todos: Jogos de RPG' })).toHaveAttribute(
      'href',
      '/explore?tipo=game&genero=role-playing-games-rpg',
    )
    expect(screen.getByRole('region', { name: 'Jogos em alta' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'RAWG' })).toHaveAttribute('href', 'https://rawg.io')
  })
})
