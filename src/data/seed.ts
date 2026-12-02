import type { CatalogSnapshot } from '../domain/types'

/**
 * Sample catalog for the group. Friends are fictional. Covers are empty, so the UI shows placeholders
 * and no copyrighted artwork ships in the repository. Real cover URLs can be added in the catalog form.
 */
export const SEED_DATA: CatalogSnapshot = {
  members: [
    { id: 'me', name: 'Você', handle: 'voce' },
    { id: 'ana', name: 'Ana Lima', handle: 'ana.lima' },
    { id: 'bruno', name: 'Bruno Reis', handle: 'bruno.reis' },
    { id: 'carla', name: 'Carla Nunes', handle: 'carla.nunes' },
  ],
  works: [
    {
      id: 'interstellar', kind: 'movie', title: 'Interestelar', year: 2014,
      genres: ['Ficção científica', 'Drama'],
      synopsis: 'Uma equipe atravessa um buraco de minhoca em busca de um novo lar para a humanidade.',
      coverUrl: '', createdBy: 'ana',
    },
    {
      id: 'rdr2', kind: 'game', title: 'Red Dead Redemption 2', year: 2018,
      genres: ['Ação', 'Aventura', 'Faroeste'],
      synopsis: 'No fim da era do velho oeste, Arthur Morgan lida com a queda de sua gangue.',
      coverUrl: '', createdBy: 'bruno',
    },
    {
      id: 'portal-sci', kind: 'movie', title: 'Viagem Multiversal', year: 2021,
      genres: ['Ficção científica', 'Comédia'],
      synopsis: 'Uma contadora descobre que pode acessar outras versões de si mesma e precisa salvar o mundo.',
      coverUrl: '', createdBy: 'carla',
    },
    {
      id: 'hades', kind: 'game', title: 'Hades', year: 2020,
      genres: ['Roguelike', 'Ação'],
      synopsis: 'Fuja do submundo grego em tentativas repetidas, ganhando poder a cada morte.',
      coverUrl: '', createdBy: 'ana',
    },
    {
      id: 'blade-dawn', kind: 'movie', title: 'Crepúsculo Neon', year: 2017,
      genres: ['Ficção científica', 'Suspense'],
      synopsis: 'Um detetive investiga replicantes numa cidade chuvosa e sem sol.',
      coverUrl: '', createdBy: 'bruno',
    },
    {
      id: 'outer-wilds', kind: 'game', title: 'Outer Wilds', year: 2019,
      genres: ['Aventura', 'Exploração', 'Mistério'],
      synopsis: 'O sistema solar se reinicia a cada 22 minutos. Descubra o segredo antes do fim.',
      coverUrl: '', createdBy: 'carla',
    },
  ],
  reviews: [
    { id: 'r1', workId: 'interstellar', memberId: 'me', rating: 5, text: 'Trilha sonora perfeita e um final que fica na cabeça.', createdAt: '2026-11-20T20:00:00.000Z' },
    { id: 'r2', workId: 'interstellar', memberId: 'ana', rating: 5, text: 'Emocionante do começo ao fim.', createdAt: '2026-11-21T10:00:00.000Z' },
    { id: 'r3', workId: 'interstellar', memberId: 'bruno', rating: 4, text: 'Um pouco longo, mas vale.', createdAt: '2026-11-22T12:00:00.000Z' },
    { id: 'r4', workId: 'rdr2', memberId: 'bruno', rating: 5, text: 'Mundo vivo e história muito forte.', createdAt: '2026-11-25T18:00:00.000Z' },
    { id: 'r5', workId: 'rdr2', memberId: 'me', rating: 4, text: 'Demora para engrenar, mas os detalhes compensam.', createdAt: '2026-11-26T19:00:00.000Z' },
    { id: 'r6', workId: 'hades', memberId: 'ana', rating: 5, text: 'Viciante. Mais uma tentativa!', createdAt: '2026-11-27T21:00:00.000Z' },
    { id: 'r7', workId: 'hades', memberId: 'carla', rating: 4, text: 'Ótimo ritmo e diálogos bem escritos.', createdAt: '2026-11-28T09:00:00.000Z' },
    { id: 'r8', workId: 'portal-sci', memberId: 'carla', rating: 4, text: 'Criativo e cheio de energia.', createdAt: '2026-11-29T11:00:00.000Z' },
    { id: 'r9', workId: 'portal-sci', memberId: 'me', rating: 3, text: 'Divertido, mas exagerado em alguns momentos.', createdAt: '2026-11-30T15:00:00.000Z' },
    { id: 'r10', workId: 'blade-dawn', memberId: 'bruno', rating: 4, text: 'Fotografia impecável.', createdAt: '2026-11-30T16:00:00.000Z' },
    { id: 'r11', workId: 'outer-wilds', memberId: 'carla', rating: 5, text: 'Descobrir coisas é a melhor parte.', createdAt: '2026-12-01T08:00:00.000Z' },
    { id: 'r12', workId: 'outer-wilds', memberId: 'ana', rating: 5, text: 'Obra-prima de design.', createdAt: '2026-12-01T09:00:00.000Z' },
  ],
  watchlist: [
    { id: 'w1', memberId: 'me', workId: 'hades', status: 'want', addedAt: '2026-11-28T10:00:00.000Z' },
    { id: 'w2', memberId: 'me', workId: 'blade-dawn', status: 'done', addedAt: '2026-11-15T10:00:00.000Z' },
    { id: 'w3', memberId: 'me', workId: 'outer-wilds', status: 'want', addedAt: '2026-12-01T10:00:00.000Z' },
  ],
}
