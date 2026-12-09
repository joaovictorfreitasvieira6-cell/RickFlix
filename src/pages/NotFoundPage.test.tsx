import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { App } from '../App'
import { LocalCatalogRepository } from '../services/repository'
import { SEED_DATA } from '../data/seed'
import { SignedIn } from '../test/signedInClient'
import { FakeTitlesApi } from '../test/fakeTitlesApi'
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

describe('unknown address', () => {
  it('shows a not-found page inside the app instead of a blank screen', () => {
    window.history.pushState({}, '', '/explorar')
    render(
      <SignedIn>
        <TitlesContext.Provider value={new FakeTitlesApi()}>
          <App repository={new LocalCatalogRepository(new MemoryStorage(), SEED_DATA)} />
        </TitlesContext.Provider>
      </SignedIn>,
    )
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Menu principal' })).toBeInTheDocument()
  })
})
