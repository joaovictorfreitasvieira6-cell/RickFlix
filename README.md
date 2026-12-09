# RickFlix (nome provisório)

Letterboxd para um grupo de amigos. Explore filmes e séries do TMDB, dê notas, escreva resenhas e veja as avaliações dos outros.

## Stack

- React 19 + Vite + TypeScript + React Router
- Filmes e séries vêm do TMDB pelo servidor (`server/`). Notas e listas são gravadas nele, com uma cópia temporária no `localStorage` para o Perfil e a Minha Dimensão (`src/services/titleSync.ts`).
- Testes: Vitest + Testing Library. Lint: oxlint.

## Scripts

```bash
npm install
npm run dev     # servidor de desenvolvimento
npm run build   # checagem de tipos e build de produção
npm run lint    # oxlint
npm test        # testes (Vitest, uma vez)
```

## Rodar servidor e site juntos

```bash
npm install
npm --prefix server install
cp server/.env.example server/.env    # defina INVITE_CODE (veja server/README.md)
npm run dev:all                        # site em http://localhost:5173, API em 127.0.0.1:3001
```

O site fala com a API pelo mesmo endereço (`/api`), por um proxy do Vite. Assim o cookie de
sessão (SameSite=Strict) funciona sem expor o servidor.

Login, filmes, séries, notas e listas usam o servidor (SQLite em `server/data/`). O perfil e as
entradas antigas de jogos ainda ficam no `localStorage` deste navegador.

## Estrutura

```
src/
  domain/      tipos, estatísticas (médias, distribuição), filtros e validações (funções puras)
  services/    interface do repositório e implementação com localStorage
  state/       contexto React com o estado do catálogo e o hook useCatalog
  data/        dados de exemplo, usados só em testes
  components/  componentes pequenos e reutilizáveis (estrelas, capa, carrossel, gráficos, formulários)
  pages/       Painel, Explorar, Obra, Perfil, Minha Dimensão
```

## Observações

- O app não mostra dados de exemplo; eles existem só para os testes.
- Nenhuma capa vai no repositório: as capas são carregadas do TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
- A página "Minha Dimensão" é a lista pessoal de "quero assistir/jogar", com marcação de concluída.
