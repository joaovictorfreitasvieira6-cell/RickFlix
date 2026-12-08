import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { SearchProvider } from '../search/SearchContext'
import { FakeWorkSearchProvider } from '../search/FakeWorkSearchProvider'
import { LocalCatalogRepository } from '../services/repository'
import { EMPTY_CATALOG } from '../services/sampleData'
import { FakeTitlesApi, result, serverWork } from '../test/fakeTitlesApi'
import { SignedIn } from '../test/signedInClient'
import { TitlesContext } from '../titles/titlesStore'

class MemoryStorage {
  private data = new Map<string, string>()
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

function open(path: string, api = new FakeTitlesApi(), repository = emptyRepository()) {
  window.history.pushState({}, '', path)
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

const emptyRepository = () => new LocalCatalogRepository(new MemoryStorage(), EMPTY_CATALOG)

beforeEach(() => window.history.pushState({}, '', '/'))

describe('Explorar', () => {
  it('shows TMDB covers for films and series and loads more', async () => {
    const { api, user } = open('/explore')
    expect(await screen.findByRole('img', { name: 'Capa de Matrix' })).toHaveAttribute(
      'src',
      'https://image.tmdb.org/t/p/w342/603.jpg',
    )
    await user.click(screen.getByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByText('Da página 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Séries' }))
    expect(await screen.findByText('Série Teste')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Lista'), 'top_rated')
    await waitFor(() => expect(api.calls).toContain('browse series top_rated 1'))
  })

  it('searches from the top field and opens a cover', async () => {
    const { user } = open('/explore')
    await user.type(screen.getByRole('searchbox'), 'matrix')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByRole('link', { name: /Matrix de Teste/ })).toHaveAttribute('href', '/titles/movie/603')
    await user.clear(screen.getByRole('searchbox'))
    await user.click(await screen.findByRole('link', { name: /Matrix/ }))
    expect(await screen.findByRole('heading', { name: 'Matrix' })).toBeInTheDocument()
  })
})

describe('title page', () => {
  it('saves the rating on the server and then mirrors it in this browser', async () => {
    const { api, repository, user } = open('/titles/movie/603')
    await user.click(await screen.findByRole('button', { name: '4 estrelas' }))
    await user.click(screen.getByRole('button', { name: 'Salvar avaliação' }))

    expect(await screen.findByRole('heading', { name: 'Sua avaliação' })).toBeInTheDocument()
    expect(api.catalog.reviews).toMatchObject([{ rating: 4 }])
    expect(repository.load().works).toMatchObject([{ id: 'srv-603', externalId: '603', coverUrl: expect.any(String) }])
    expect(repository.load().reviews).toMatchObject([{ workId: 'srv-603', memberId: 'me', rating: 4 }])
  })

  it('shows the error and mirrors nothing when the server fails', async () => {
    const api = new FakeTitlesApi()
    api.failWrites = true
    const { repository, user } = open('/titles/movie/603', api)
    await user.click(await screen.findByRole('button', { name: '4 estrelas' }))
    await user.click(screen.getByRole('button', { name: 'Salvar avaliação' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('erro 500')
    await user.click(screen.getByRole('button', { name: 'Quero assistir' }))
    expect(repository.load()).toEqual(EMPTY_CATALOG)
  })

  it("shows friends' ratings from the server", async () => {
    const api = new FakeTitlesApi()
    api.catalog.members.push({ id: 'ana', name: 'Ana' })
    api.catalog.works.push(serverWork(api.titles[0]))
    api.catalog.reviews.push({
      id: 'r',
      workId: 'srv-603',
      memberId: 'ana',
      rating: 5,
      text: 'Ótimo',
      updatedAt: '2026-12-01',
    })
    open('/titles/movie/603', api)
    expect(await screen.findByText('Ana')).toBeInTheDocument()
    expect(screen.getByText('Ótimo')).toBeInTheDocument()
  })

  it('adds to the list and keeps server and browser together when removing', async () => {
    const { api, repository, user } = open('/titles/series/603')
    await user.click(await screen.findByRole('button', { name: 'Quero assistir' }))
    expect(await screen.findByRole('button', { name: 'Já está na sua lista' })).toBeDisabled()

    await user.click(screen.getByRole('link', { name: 'Minha Dimensão' }))
    expect(screen.getByRole('img', { name: 'Capa de Série Teste', hidden: true })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Marcar como concluída' }))
    await waitFor(() => expect(api.watch.get('srv-603')).toBe('done'))
    await user.click(await screen.findByRole('button', { name: 'Remover' }))
    await waitFor(() => expect(repository.load().watchlist).toEqual([]))
    expect(api.watch.size).toBe(0)
  })
})

describe('Painel', () => {
  it('shows TMDB highlights and a friendly empty state', async () => {
    open('/')
    expect(await screen.findByRole('link', { name: 'Ver obra' })).toHaveAttribute('href', '/titles/movie/603')
    expect(await screen.findByText(/Ninguém avaliou nada ainda/)).toBeInTheDocument()
    expect(screen.queryByText('Outer Wilds')).not.toBeInTheDocument()
  })

  it("shows the group's real ratings with covers", async () => {
    const api = new FakeTitlesApi([result('movie', '603', 'Matrix')])
    api.catalog.works.push(serverWork(api.titles[0]))
    api.catalog.reviews.push({
      id: 'r',
      workId: 'srv-603',
      memberId: 'me',
      rating: 5,
      text: 'Ótimo',
      updatedAt: '2026-12-01',
    })
    open('/', api)
    expect(await screen.findByRole('region', { name: 'Adicionadas recentemente' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Mais bem avaliados' })).toBeInTheDocument()
    expect(screen.getByText('Ótimo')).toBeInTheDocument()
  })
})

describe('covers and removed screens', () => {
  it('asks the server for the cover of a saved TMDB title that has none', async () => {
    const repository = emptyRepository()
    const item = result('movie', '603', 'Matrix')
    repository.mirrorTitle({ ...item, id: 'srv-603', coverUrl: '', createdBy: 'me' }, 'me', {
      watch: 'want',
    })
    open('/my-list', new FakeTitlesApi(), repository)
    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'Capa de Matrix', hidden: true })).toHaveAttribute('src', item.coverUrl),
    )
  })

  it('has no manual entry in the menu or at its old address', () => {
    open('/works/new')
    expect(screen.queryByRole('link', { name: 'Cadastrar obra' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cadastrar' })).not.toBeInTheDocument()
    expect(screen.getByText('Obra não encontrada.')).toBeInTheDocument()
  })

  it('credits TMDB with the required sentence and logo', () => {
    open('/explore')
    expect(
      screen.getByText(/This product uses the TMDB API but is not endorsed or certified by TMDB/),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'The Movie Database (TMDB)' })).toBeInTheDocument()
  })
})
