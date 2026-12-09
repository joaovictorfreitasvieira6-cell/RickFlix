/** Attribution TMDB and RAWG require from apps that use their APIs. */
export function TmdbCredit() {
  return (
    <footer className="tmdb-credit muted">
      <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
        <img src="/tmdb-logo.svg" alt="The Movie Database (TMDB)" width="90" />
      </a>
      <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <p>
        Dados e imagens de jogos:{' '}
        <a href="https://rawg.io" target="_blank" rel="noreferrer">
          RAWG
        </a>
      </p>
    </footer>
  )
}
