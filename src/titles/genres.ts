import type { WorkKind } from '../domain/types'

export interface Genre {
  /** TMDB genre id, or RAWG category for games. Each kind has its own list. */
  id: number | string
  /** Chip in Explorar. */
  label: string
  /** Shelf in the Painel; categories without one are only chips. */
  shelf?: string
}

/** The categories shown, in order. The server refuses values it does not know. */
export const GENRES: Record<WorkKind, Genre[]> = {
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
  game: [
    { id: 'action', label: 'Ação', shelf: 'Jogos de ação' },
    { id: 'role-playing-games-rpg', label: 'RPG', shelf: 'Jogos de RPG' },
    { id: 'adventure', label: 'Aventura', shelf: 'Jogos de aventura' },
    { id: 'horror', label: 'Terror', shelf: 'Jogos de terror' },
    { id: 'racing', label: 'Corrida', shelf: 'Jogos de corrida' },
    { id: 'shooter', label: 'Tiro' },
    { id: 'strategy', label: 'Estratégia' },
    { id: 'sports', label: 'Esportes' },
    { id: 'puzzle', label: 'Quebra-cabeça' },
    { id: 'platformer', label: 'Plataforma' },
    { id: 'fighting', label: 'Luta' },
    { id: 'indie', label: 'Indie' },
    { id: 'simulation', label: 'Simulação' },
  ],
}

/** Explorar's address for one category. */
export const genreUrl = (kind: WorkKind, genre: number | string) =>
  kind === 'movie' ? `/explore?genero=${genre}` : `/explore?tipo=${kind}&genero=${genre}`
