import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './AppShell'
import { CatalogProvider } from '../state/CatalogContext'
import { useCatalog } from '../state/useCatalog'
import { LocalCatalogRepository, STORAGE_FULL_MESSAGE } from '../services/repository'
import { SEED_DATA } from '../data/seed'
import { SignedIn } from '../test/signedInClient'
import { FakeTitlesApi } from '../test/fakeTitlesApi'
import { TitlesContext } from '../titles/titlesStore'

function FullStorage() {
  return {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError')
    },
  }
}

function AddToListButton() {
  const { addToWatchlist } = useCatalog()
  return (
    <button type="button" onClick={() => addToWatchlist('hades')}>
      Adicionar
    </button>
  )
}

describe('storage failure banner', () => {
  it('shows a clear message when a change cannot be saved, and the page keeps working', async () => {
    const repository = new LocalCatalogRepository(FullStorage(), SEED_DATA)
    render(
      <SignedIn>
        <TitlesContext.Provider value={new FakeTitlesApi()}>
          <MemoryRouter initialEntries={['/']}>
            <CatalogProvider repository={repository} currentMemberId="me">
              <Routes>
                <Route element={<AppShell />}>
                  <Route index element={<AddToListButton />} />
                </Route>
              </Routes>
            </CatalogProvider>
          </MemoryRouter>
        </TitlesContext.Provider>
      </SignedIn>,
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Adicionar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(STORAGE_FULL_MESSAGE)
    expect(screen.getByRole('button', { name: 'Adicionar' })).toBeInTheDocument()
  })
})
