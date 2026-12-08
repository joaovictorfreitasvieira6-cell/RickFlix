import type { WorkKind } from './types'

export const KIND_LABELS: Record<WorkKind, string> = { movie: 'Filme', series: 'Série', game: 'Jogo' }

/** The "to do" label: films and series are watched, games are played. */
export const wantLabel = (kind: WorkKind) => (kind === 'game' ? 'Quero jogar' : 'Quero assistir')
