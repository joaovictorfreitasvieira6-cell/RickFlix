import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { LocalCatalogRepository } from './services/repository'
import { SEED_DATA } from './data/seed'
import { StarRating } from './components/StarRating'
import { SearchProvider } from './search/SearchContext'
import { FakeWorkSearchProvider } from './search/FakeWorkSearchProvider'
import { SignedIn } from './test/signedInClient'
import { FakeTitlesApi } from './test/fakeTitlesApi'
import { TitlesContext } from './titles/titlesStore'

class MemoryStorage {
  private data = new Map<string, string>()
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

function renderAt(path: string) {
  window.history.pushState({}, '', path)
  const repository = new LocalCatalogRepository(new MemoryStorage(), SEED_DATA)
  return render(
    <SignedIn>
      <TitlesContext.Provider value={new FakeTitlesApi()}>
        <SearchProvider provider={new FakeWorkSearchProvider()}>
          <App repository={repository} />
        </SearchProvider>
      </TitlesContext.Provider>
    </SignedIn>,
  )
}

beforeEach(() => {
  window.history.pushState({}, '', '/')
})

describe('navigation', () => {
  it('shows the four sections in the navigation dock', () => {
    renderAt('/')
    const menu = screen.getByRole('navigation')
    for (const label of ['Painel', 'Explorar', 'Perfil', 'Minha Dimensão']) {
      expect(within(menu).getByRole('link', { name: label })).toBeInTheDocument()
    }
  })
})

describe('work page', () => {
  it('labels threads as a local preview and requires confirmation to reveal a spoiler', async () => {
    renderAt('/works/outer-wilds')
    const user = userEvent.setup()
    expect(screen.getByText(/tópicos, respostas e votos não são salvos/)).toBeInTheDocument()
    const reveal = screen.getAllByRole('button', { name: 'Revelar spoiler' })[0]
    await user.click(reveal)
    expect(reveal).not.toBeInTheDocument()
  })

  it('lets you rate a work and write a review, and shows it afterwards', async () => {
    renderAt('/works/outer-wilds')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '4 estrelas' }))
    await user.type(screen.getByLabelText('Resenha (opcional)'), 'Muito bom')
    await user.click(screen.getByRole('button', { name: 'Salvar avaliação' }))

    expect(screen.getByRole('heading', { name: 'Sua avaliação' })).toBeInTheDocument()
    expect(screen.getByText('Muito bom')).toBeInTheDocument()
  })

  it('shows an error when saving without a rating', async () => {
    renderAt('/works/hades')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Salvar avaliação' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha uma nota')
  })

  it('shows a message for a work that does not exist', () => {
    renderAt('/works/nao-existe')
    expect(screen.getByText('Obra não encontrada.')).toBeInTheDocument()
  })
})

describe('my list (Minha Dimensão)', () => {
  it('marks a game as done and removes it', async () => {
    renderAt('/my-list')
    const user = userEvent.setup()

    expect(screen.getByRole('link', { name: 'Hades' })).toBeInTheDocument()

    const row = screen.getByRole('link', { name: 'Hades' }).closest('li') as HTMLElement
    await user.click(within(row).getByRole('button', { name: 'Marcar como concluída' }))
    expect(within(row).getByRole('button', { name: 'Marcar como pendente' })).toBeInTheDocument()

    await user.click(within(row).getByRole('button', { name: 'Remover' }))
    expect(screen.queryByRole('link', { name: 'Hades' })).not.toBeInTheDocument()
  })
})

describe('star rating', () => {
  it('reports the chosen value when editable', async () => {
    const chosen: number[] = []
    render(<StarRating value={0} onChange={(value) => chosen.push(value)} label="Teste" />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: '3 estrelas' }))
    expect(chosen).toEqual([3])
  })

  it('is read-only without onChange and describes its value', () => {
    render(<StarRating value={4} label="Média" />)
    expect(screen.getByRole('img', { name: 'Média: 4 de 5' })).toBeInTheDocument()
  })
})

describe('profile editing', () => {
  it('lets the owner pick a ranked top film and shows it first in the showcase', async () => {
    renderAt('/profile')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    await user.click(screen.getByRole('checkbox', { name: /Crepúsculo Neon/ }))
    await user.click(screen.getByRole('checkbox', { name: /Interestelar/ }))
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }))

    const showcase = screen.getByRole('region', { name: 'Top filmes' })
    const items = within(showcase).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Crepúsculo Neon')
    expect(items[1]).toHaveTextContent('Interestelar')
    expect(within(showcase).getByText('Escolhidos pelo membro')).toBeInTheDocument()
  })

  it("does not offer editing on another member's profile", () => {
    renderAt('/profile/ana')
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).not.toBeInTheDocument()
  })

  it('shows the automatic top when the owner has not picked any film', () => {
    renderAt('/profile')
    const showcase = screen.getByRole('region', { name: 'Top filmes' })
    expect(within(showcase).getByText('Automático: melhores notas')).toBeInTheDocument()
  })
})
