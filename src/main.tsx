import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { SEED_DATA } from './data/seed'
import { LocalCatalogRepository } from './services/repository'
import { ALLOW_LOCAL_HTTP } from './config'

const repository = new LocalCatalogRepository(window.localStorage, SEED_DATA, undefined, ALLOW_LOCAL_HTTP)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App repository={repository} />
  </StrictMode>,
)
