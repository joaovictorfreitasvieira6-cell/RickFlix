import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { CatalogProvider } from './state/CatalogContext'
import type { CatalogRepository } from './services/repository'
import { DashboardPage } from './pages/DashboardPage'
import { ExplorePage } from './pages/ExplorePage'
import { WorkPage } from './pages/WorkPage'
import { ProfilePage } from './pages/ProfilePage'
import { WatchlistPage } from './pages/WatchlistPage'
import { TitlePage } from './pages/TitlePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { RequireAuth } from './auth/RequireAuth'
import { NotFoundPage } from './pages/NotFoundPage'

export const CURRENT_MEMBER_ID = 'me'

interface AppProps {
  repository: CatalogRepository
}

/** Public sign-in and sign-up screens, and the protected pages behind RequireAuth. */
export function App({ repository }: AppProps) {
  return (
    <CatalogProvider repository={repository} currentMemberId={CURRENT_MEMBER_ID}>
      <BrowserRouter>
        <Routes>
          <Route path="entrar" element={<LoginPage />} />
          <Route path="criar-conta" element={<RegisterPage />} />
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="titles/:kind/:externalId" element={<TitlePage />} />
            <Route path="works/:workId" element={<WorkPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="profile/:memberId" element={<ProfilePage />} />
            <Route path="my-list" element={<WatchlistPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CatalogProvider>
  )
}
