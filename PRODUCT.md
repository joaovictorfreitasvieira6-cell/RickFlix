# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Comunidade aberta de pessoas interessadas em cinema e jogos que querem registrar obras, avaliar, escrever recomendações e debater cada título em threads dedicadas.
- **Friend spaces:** Grupos de amigos dentro da comunidade que compartilham listas, notas e recomendações entre si sem perder o acesso às discussões públicas da comunidade.

## Product Purpose

Reunir em um único lugar o registro e recomendação de filmes e jogos (estilo Letterboxd + Backloggd) com fóruns de discussão por obra no estilo de threads com upvote (estilo Reddit), permitindo que membros entrem por provedores de autenticação, construam suas listas pessoais ("Minha Dimensão") e debatam cada título com profundidade e identidade visual autoral.

## Positioning

Diferente de catálogos centrados apenas em diário/nota (Letterboxd, Backloggd) ou fóruns genéricos desconectados do acervo (Reddit), o RickFlix acopla **catálogo curado + avaliações/recomendações + backlog pessoal + threads com upvote por obra + espaços para grupos de amigos** na mesma plataforma em português (PT-BR).

## Operating Context

- **Idioma principal:** PT-BR primeiro.
- **Fluxos centrais:**
  - Cadastro/login via provedores externos (OAuth), substituindo ou evoluindo o fluxo atual de invite-code no servidor.
  - Busca e importação de obras via provedores externos (TMDB para filmes, RAWG para jogos) com fallback manual e sem chaves expostas no navegador.
  - Registro de notas (1–5 estrelas), resenhas/recomendações e lista pessoal ("Minha Dimensão": quero assistir/jogar vs. concluído).
  - Criação e participação em threads/tópicos por obra com sistema de upvotes e comentários.
  - Participação em espaços/grupos de amigos para filtrar e comparar recomendações do círculo próximo.
- **Operação de engenharia:** Desenvolvimento orientado por GitHub Issues (`joaovictorfreitasvieira6-cell/RickFlix`), PRs, pre-commit hooks (`husky` + `lint-staged` + testes) e GitHub Actions CI.

## Capabilities and Constraints

- **Já existente no repositório (ponto de partida):**
  - Frontend React 19 + Vite + TypeScript + React Router persistindo localmente em `localStorage` (`src/services/repository.ts`), ainda desconectado da API.
  - Backend Fastify 5 + Node 24 + `node:sqlite` + Zod (`server/`) com auth por `INVITE_CODE` + sessão em cookie `HttpOnly` (`SameSite=Strict`), busca TMDB/RAWG (com fixtures offline), obras, reviews e watchlist.
- **Restrições duráveis:**
  - **Direitos autorais de capas:** Nenhuma imagem com copyright pode ser commitada no repositório; exemplos usam placeholders e capas externas só entram via URL `https:` validada (ou API oficial em runtime).
  - **Segurança no navegador:** Chaves de TMDB/RAWG e segredos ficam exclusivamente no backend; campos de texto são renderizados como texto seguro (sem `dangerouslySetInnerHTML`).
- **Decisões fechadas para a V1:**
  - **Persistência e cache:** PostgreSQL como banco principal (evoluindo do protótipo em SQLite) e Redis para caching.
  - **Proteção contra spoilers:** Threads e comentários suportam marcação explícita de spoiler, com preferência do usuário e confirmação explícita antes de revelar conteúdo marcado.
- **Decisões em aberto (a resolver no `/wayfinder`):**
  - Nome definitivo do produto ("RickFlix" mantido na V1; pode mudar depois).
  - Provedores de OAuth suportados e modelo exato de transição/convivência com o auth atual por `INVITE_CODE`.
  - Infraestrutura de deploy, provedor de PostgreSQL/Redis e estratégia de cache/migrações.
  - Modelo de espaços de amigos (visibilidade pública vs. privada de listas, reviews e threads).
  - Estrutura de threads aninhadas, moderação e ranking por upvote.
  - Integração completa do frontend ao backend.

## Brand Commitments

- **Nome atual:** RickFlix (marcado como provisório até confirmação final).
- **Idioma:** Português do Brasil (PT-BR) como idioma primário de toda a interface.
- **Ambição autoral:** Todas as telas devem carregar identidade artística forte e consistente, estruturada por um Design System durável (sem aparência genérica de template padrão).
- **Referência visual vinculante:** Mesclagem com **peso principal em Rick and Morty** combinada a **traços secundários de Metal Gear / Yoji Shinkawa** (direção artística autoral, não template genérico).

## Evidence on Hand

- `README.md` e `src/`: protótipo funcional de catálogo, avaliações, carrossel, perfil, "Minha Dimensão" e cadastro manual usando dados fictícios em `src/data/seed.ts` (8 suítes Vitest / 90 testes passando).
- `server/README.md` e `server/`: API Fastify testada (5 suítes Vitest / 69 testes passando) cobrindo auth por invite, busca TMDB/RAWG com fixtures, obras, reviews e watchlist.
- **Ausências explícitas:** Ainda não há usuários reais, depoimentos, produção publicada, login OAuth, grupos de amigos nem threads/upvotes implementados — não fabricar métricas, usuários ou provas sociais inexistentes.

## Product Principles

1. **Obra no centro:** Catálogo, avaliações, recomendações e threads convergem para a página da obra; discutir e catalogar acontecem no mesmo fluxo.
2. **Comunidade aberta, círculo próximo preservado:** Qualquer pessoa entra e contribui nas threads públicas, mas grupos de amigos mantêm curadoria e leitura focada entre pares.
3. **Contratos antes de superfícies:** Toda regra de acesso, moderação e integração front-back nasce sobre limites claros e testáveis, sem duplicar verdade de negócio.
4. **Identidade consistente em cada tela:** Navegação, estado vazio, formulário e discussão obedecem ao mesmo sistema visual e de linguagem, sem telas "sobrando" fora do padrão.
