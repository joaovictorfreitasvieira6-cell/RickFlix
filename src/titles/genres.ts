import type { TitleKind } from '../domain/types'

export interface Genre {
  /** TMDB id. Films and series have separate lists, so there is no film "Terror" among series. */
  id: number
  /** Chip in Explorar. */
  label: string
  /** Shelf in the Painel. */
  shelf: string
}

/** The categories shown, in order. The server accepts these and the other TMDB genres of each kind. */
export const GENRES: Record<TitleKind, Genre[]> = {
  movie: [
    { id: 28, label: 'Ação', shelf: 'Filmes de ação' },
    { id: 35, label: 'Comédia', shelf: 'Filmes de comédia' },
    { id: 27, label: 'Terror', shelf: 'Filmes de terror' },
    { id: 10749, label: 'Romance', shelf: 'Filmes de romance' },
    { id: 878, label: 'Ficção científica', shelf: 'Filmes de ficção científica' },
    { id: 16, label: 'Animação', shelf: 'Filmes de animação' },
    { id: 18, label: 'Drama', shelf: 'Filmes de drama' },
    { id: 53, label: 'Suspense', shelf: 'Filmes de suspense' },
    { id: 99, label: 'Documentário', shelf: 'Documentários' },
  ],
  series: [
    { id: 35, label: 'Comédia', shelf: 'Séries de comédia' },
    { id: 18, label: 'Drama', shelf: 'Séries de drama' },
    { id: 80, label: 'Crime', shelf: 'Séries de crime' },
    { id: 16, label: 'Animação', shelf: 'Séries de animação' },
    { id: 10765, label: 'Sci-Fi & Fantasia', shelf: 'Séries de ficção científica e fantasia' },
    { id: 9648, label: 'Mistério', shelf: 'Séries de mistério' },
  ],
}

/** Explorar's address for one category. */
export const genreUrl = (kind: TitleKind, genre: number) =>
  kind === 'series' ? `/explore?tipo=series&genero=${genre}` : `/explore?genero=${genre}`
