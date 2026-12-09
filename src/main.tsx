import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { EMPTY_CATALOG, withoutSampleData } from './services/sampleData'
import { HttpTitlesApi } from './titles/TitlesApi'
import { TitlesContext } from './titles/titlesStore'
import { LocalCatalogRepository } from './services/repository'
import { ALLOW_LOCAL_HTTP } from './config'
import { HttpWorkSearchProvider, baseUrlFromEnv } from './search/HttpWorkSearchProvider'
import { SearchProvider } from './search/SearchContext'
import { AuthClient } from './auth/AuthClient'
import { SessionProvider } from './auth/SessionProvider'

const repository = new LocalCatalogRepository(
  window.localStorage,
  EMPTY_CATALOG,
  undefined,
  ALLOW_LOCAL_HTTP,
  withoutSampleData,
)
const titlesApi = new HttpTitlesApi(baseUrlFromEnv(import.meta.env.VITE_API_BASE_URL))
const searchProvider = new HttpWorkSearchProvider(baseUrlFromEnv(import.meta.env.VITE_API_BASE_URL))
// Empty base URL: the same origin, so the Vite proxy forwards /api to the server.
const authClient = new AuthClient(baseUrlFromEnv(import.meta.env.VITE_API_BASE_URL))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider client={authClient}>
      <SearchProvider provider={searchProvider}>
        <TitlesContext.Provider value={titlesApi}>
          <App repository={repository} />
        </TitlesContext.Provider>
      </SearchProvider>
    </SessionProvider>
  </StrictMode>,
)
