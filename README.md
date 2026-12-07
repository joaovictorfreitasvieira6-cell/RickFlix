# RickFlix (nome provisório)

Letterboxd + backlog de jogos para um grupo de amigos. Registre filmes e jogos, dê notas, escreva resenhas e veja as avaliações dos outros.

## Stack

- React 19 + Vite + TypeScript + React Router
- Dados mock tipados com uma camada de repositório (`src/services/repository.ts`). Hoje guarda no `localStorage`; para usar um backend, basta uma nova implementação da interface `CatalogRepository`.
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

Login e cadastro usam o servidor (SQLite em `server/data/`). Catálogo, resenhas e listas ainda
ficam no `localStorage` deste navegador: passar isso para o servidor é a próxima etapa.

## Estrutura

```
src/
  domain/      tipos, estatísticas (médias, distribuição), filtros e validações (funções puras)
  services/    interface do repositório e implementação com localStorage
  state/       contexto React com o estado do catálogo e o hook useCatalog
  data/        dados de exemplo (amigos fictícios)
  components/  componentes pequenos e reutilizáveis (estrelas, capa, carrossel, gráficos, formulários)
  pages/       Dashboard, Explorar, Obra, Perfil, Minha Dimensão, Cadastrar obra
```

## Observações

- Os amigos dos dados de exemplo são fictícios.
- Nenhuma capa com copyright vai no repositório: as obras de exemplo usam placeholders, e capas podem ser adicionadas por URL no formulário de cadastro.
- A página "Minha Dimensão" é a lista pessoal de "quero assistir/jogar", com marcação de concluída.
