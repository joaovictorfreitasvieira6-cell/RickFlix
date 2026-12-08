import { buildApp } from './app.js'
import { loadConfig } from './config.js'

const config = loadConfig()
const app = await buildApp({ config })

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close().then(() => process.exit(0))
  })
}

await app.listen({ host: config.host, port: config.port })
app.log.info(
  {
    movieSearch: config.tmdbApiKey ? 'tmdb' : 'fixtures',
    gameSearch: config.rawgApiKey ? 'rawg' : 'fixtures',
    corsOrigin: config.corsOrigin,
  },
  'RickFlix server ready',
)
