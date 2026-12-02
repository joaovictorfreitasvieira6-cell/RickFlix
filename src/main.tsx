import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { SEED_DATA } from './data/seed'
import { LocalCatalogRepository } from './services/repository'
import { ALLOW_LOCAL_HTTP } from './config'
import { HttpWorkSearchProvider, baseUrlFromEnv } from './search/HttpWorkSearchProvider'
import { SearchProvider } from './search/SearchContext'

const repository = new LocalCatalogRepository(window.localStorage, SEED_DATA, undefined, ALLOW_LOCAL_HTTP)
const searchProvider = new HttpWorkSearchProvider(baseUrlFromEnv(import.meta.env.VITE_API_BASE_URL))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SearchProvider provider={searchProvider}>
      <App repository={repository} />
    </SearchProvider>
  </StrictMode>,
)
