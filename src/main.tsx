import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { SEED_DATA } from './data/seed'
import { LocalCatalogRepository } from './services/repository'
import { ALLOW_LOCAL_HTTP } from './config'
import { HttpWorkSearchProvider, baseUrlFromEnv } from './search/HttpWorkSearchProvider'
import { SearchProvider } from './search/SearchContext'
import { AuthClient } from './auth/AuthClient'
import { SessionProvider } from './auth/SessionProvider'

const repository = new LocalCatalogRepository(window.localStorage, SEED_DATA, undefined, ALLOW_LOCAL_HTTP)
const searchProvider = new HttpWorkSearchProvider(baseUrlFromEnv(import.meta.env.VITE_API_BASE_URL))
// Empty base URL: the same origin, so the Vite proxy forwards /api to the server.
const authClient = new AuthClient(baseUrlFromEnv(import.meta.env.VITE_API_BASE_URL))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider client={authClient}>
      <SearchProvider provider={searchProvider}>
        <App repository={repository} />
      </SearchProvider>
    </SessionProvider>
  </StrictMode>,
)
