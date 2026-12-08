# Pesquisa: Infraestrutura de Deploy, PostgreSQL Gerenciado, Redis e Acesso a Dados (Fastify 5 + React)

> **Contexto:** Documento de pesquisa para a issue [#5](https://github.com/joaovictorfreitasvieira6-cell/RickFlix/issues/5) do RickFlix. Avalia opções de hospedagem, banco de dados PostgreSQL gerenciado, Redis gerenciado, acesso a dados/migrações em TypeScript e cliente Redis para a stack atual do repositório: frontend **React 19 + Vite 8** (SPA) e backend **Fastify 5 + Node 24 + TypeScript (ESM)** com Zod e `@fastify/rate-limit`.
>
> **Terminologia:** Este documento usa os termos de domínio definidos em [`GLOSSARY.md`](../../GLOSSARY.md) (**Obra**, **Usuário**, **Review**, **Thread**, **Upvote**, **Círculo**, **Watchlist**, **Spoiler**).

---

## Resumo Executivo (Recomendações)

| Eixo | Recomendação Principal | Alternativa Forte | Evitar na V1 |
| --- | --- | --- | --- |
| **Deploy + Postgres + Redis** | **Caminho A (Latência Brasil + Custo Mínimo):** Frontend em Cloudflare Workers Static Assets ($0) + Fastify no **Fly.io (`gru` São Paulo)** + **Neon Postgres (`aws-sa-east-1`)** + **Upstash Redis (`sa-east-1`)** | **Caminho B (Painel Único / Menor Fricção):** **Railway Hobby** ($5/mês em créditos) para SPA + Fastify + Postgres + Redis em rede privada (região US East) | Render Free em produção (Postgres gratuito expira em 30 dias; Web Service dorme com ~1 min de cold start) |
| **Roteamento de Cookies** | **Domínio customizado único** (ex.: `app.dominio` + `api.dominio`, ou proxy `/api/*` na mesma origem) + revisão de `SameSite=Strict` para `SameSite=Lax` quando OAuth entrar | Proxy reverso `/api/*` no edge (Cloudflare/Vercel/Render) ou no mesmo host (Coolify/Traefik) | Depender de subdomínios padrão de PaaS (`*.onrender.com`, `*.fly.dev`, `*.up.railway.app`, `*.vercel.app`, `*.pages.dev`), que estão na Public Suffix List |
| **PostgreSQL + Migrações (TS)** | **`drizzle-orm` + `drizzle-kit` + `pg`** | **`kysely` + `pg` + `kysely-codegen`** | `pg` puro sem query builder tipado (alto risco de drift ao expandir para **Threads**, **Upvotes**, **Círculos** e OAuth) |
| **Cliente Redis (Node 24)** | **`ioredis`** sobre TCP/TLS (`rediss://`), reutilizado no `@fastify/rate-limit` e no cache de aplicação | **`@upstash/redis` (HTTP)** apenas se o Fastify rodar em serverless puro (Vercel Functions) | `node-redis` com `@fastify/rate-limit` se não houver motivação específica (exige manter um `Custom Store` próprio) |

---

## 1. Hospedagem e Infraestrutura (React/Vite + Fastify 5/Node 24 + PostgreSQL + Redis)

### 1.1 Contexto Atual do Repositório
- **Frontend (`package.json`):** React 19, React Router 7, Vite 8 — artefato final é uma SPA estática (`dist/`), sem SSR.
- **Backend (`server/package.json`):** Fastify `^5.12.8`, `"type": "module"`, `"engines": { "node": ">=24" }`, `@fastify/cookie`, `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, `zod`.
- **Requisitos fechados (`PRODUCT.md`):** PT-BR primeiro (público primário no Brasil), PostgreSQL como banco principal, Redis para caching/rate-limit, chaves TMDB/RAWG restritas ao backend, equipe pequena.

### 1.2 Comparativo das Opções de Infraestrutura

| Opção | DX & Deploy | Node 24 | Custo Inicial (Free / Hobby / Starter) | Cold Start | Região Brasil / LatAm | Complexidade Operacional |
| --- | --- | --- | --- | --- | --- | --- |
| **Railway** (All-in-one: SPA + Fastify + Postgres + Redis) | Muito alta; deploy por Git com **Railpack** (zero-config) e rede privada automática (`*.railway.internal`) | Sim (Railpack via `engines`/`.nvmrc` ou Dockerfile) | **Free:** $0 (~$1 crédito/mês; dorme após 5–10 min). **Hobby:** **$5/mês** (inclui $5 de uso; RAM $10/GB-mês, CPU $20/vCPU-mês, volume $0,15/GB-mês, egress $0,05/GB) | Zero no Hobby (always-on); sleep no Free | **Não** (apenas US West, US East, EU West, SE Asia; edge anycast roteia para US East) | **Muito baixa** (1 painel, 1 fatura, rede privada pronta) |
| **Fly.io** (Machines + Managed Postgres / Neon + Upstash) | Alta via `flyctl` + `Dockerfile`; mais controle de VM/rede que Railway | Sim (Dockerfile oficial `node:24-slim`) | **Compute:** pay-per-second sem taxa fixa (`shared-cpu-1x` 256 MB ~$2,19/mês; 512 MB ~$3,69/mês em região base; multiplicador em `gru`). **MPG:** Developer ~$4/mês; Basic $38/mês. **Upstash Redis:** Free ou PAYG | Zero se always-on; centenas de ms a poucos s com `auto_stop_machines = "stop"/"suspend"` ($0 compute parado; $0,15/GB rootfs) | **Sim — `gru` (São Paulo)** para Machines e Managed Postgres | **Baixa a Média** (exige `Dockerfile` e `fly.toml`) |
| **Render** (Static Site + Web Service + Postgres + Key Value) | Muito alta; blueprints, Static Site grátis com rewrites/proxy | Sim (`NODE_VERSION`, `.node-version`, `.nvmrc`, `engines`) | **Free:** Static grátis, Web 750h/mês, **Postgres expira em 30 dias** (+14d carência), Key Value 25 MB volátil. **Always-on pago:** Web Starter $7 + Postgres Basic $6 + Key Value Starter $10 = **$23/mês** | **Alto no Free** (Web dorme após 15 min; ~1 min para acordar); zero no Starter pago | Não há região no Brasil (US/EU/Singapore) | **Baixa** (porém caro no tier always-on completo) |
| **Desacoplado Gerenciado:** Cloudflare Workers (Static) ou Vercel + Fly/Railway + **Neon** + **Upstash** | Alta; cada peça usa líder especialista; requer gerir 3–4 contas/variáveis | Sim (Vercel suporta Node 24 e Fastify nativamente; Fly/Railway via container) | **Cloudflare Workers Static:** $0 ilimitado (Workers Free: 100k req/dia). **Neon:** Free $0 (1 GB, 100 CU-h/mês) → Launch PAYG ($0,106/CU-h + $0,35/GB-mês). **Upstash:** Free $0 (250 MB, 500k cmd/mês) → PAYG ($0,20/100k cmd). **Vercel:** Hobby $0 (não-comercial) / Pro $20/seat | **Neon Free** tem scale-to-zero após 5 min (não desativável no Free). Cloudflare Static: zero. Vercel Functions: baixo com Fluid Compute | **Sim:** Neon `aws-sa-east-1` (São Paulo), Upstash `sa-east-1` (São Paulo), Fly `gru` (São Paulo), Cloudflare edge no Brasil | **Média** (3–4 provedores, mais secrets e observabilidade distribuída) |
| **VPS Self-hosted + Coolify** (ex.: Hetzner Cloud) | Boa após setup inicial; painel Git-push com **Traefik** (padrão) ou **Caddy** + SSL automático | Sim (Dockerfile / Nixpacks) | **Hetzner CX23** (2 vCPU, 4 GB RAM, 40 GB NVMe): **€5,49–€5,99/mês** (com IPv4). **CAX11** (ARM): €5,99–€6,49/mês. Coolify é open-source ($0). Exige mín. 2 vCPU / 2 GB RAM (4 GB recomendado) | **Zero** (tudo always-on no mesmo host) | Hetzner tem US/EU/SG (sem Brasil); VPS no Brasil custa mais por GB de RAM | **Alta para equipe pequena** (SO, segurança, backups de Postgres, upgrades Docker, disco e failover ficam por conta da equipe) |

### 1.3 Fontes Primárias da Seção 1
- **Railway:** planos e cobrança por segundo ([docs.railway.com/reference/pricing/plans](https://docs.railway.com/reference/pricing/plans)), regiões disponíveis ([docs.railway.com/reference/regions](https://docs.railway.com/reference/regions)), rede privada ([docs.railway.com/guides/private-networking](https://docs.railway.com/guides/private-networking)), domínios customizados ([docs.railway.com/guides/public-networking](https://docs.railway.com/guides/public-networking)) e builder Railpack ([railpack.com](https://railpack.com/)).
- **Fly.io:** preços de Machines, volumes e Managed Postgres ([fly.io/docs/about/pricing](https://fly.io/docs/about/pricing/)), visão geral do Managed Postgres ([fly.io/docs/mpg/overview](https://fly.io/docs/mpg/overview/)), regiões incluindo `gru` ([fly.io/docs/reference/regions](https://fly.io/docs/reference/regions/)), auto-stop/auto-start ([fly.io/docs/launch/autostop-autostart](https://fly.io/docs/launch/autostop-autostart/)) e integração Upstash Redis ([fly.io/docs/upstash/redis](https://fly.io/docs/upstash/redis/)).
- **Render:** preços de Web Service, Postgres e Key Value ([render.com/pricing](https://render.com/pricing)), limites do Free tier incluindo expiração de 30 dias do Postgres e spin-down de 15 min ([render.com/docs/free](https://render.com/docs/free)), Render Key Value compatível com Redis/Valkey ([render.com/docs/key-value](https://render.com/docs/key-value)), configuração de versão do Node ([render.com/docs/node-version](https://render.com/docs/node-version)) e rewrites em Static Sites ([render.com/docs/redirects-rewrites](https://render.com/docs/redirects-rewrites)).
- **Neon:** planos e limites Free/Launch/Scale ([neon.com/pricing](https://neon.com/pricing), [neon.com/docs/introduction/plans](https://neon.com/docs/introduction/plans)) e regiões incluindo `aws-sa-east-1` ([neon.com/docs/introduction/regions](https://neon.com/docs/introduction/regions)).
- **Upstash:** preços Free/PAYG/Fixed ([upstash.com/pricing/redis](https://upstash.com/pricing/redis)), documentação geral, SDK REST e compatibilidade Redis ([upstash.com/docs/redis/overall/getstarted](https://upstash.com/docs/redis/overall/getstarted), [upstash.com/docs/redis/sdks/ts/overview](https://upstash.com/docs/redis/sdks/ts/overview), [upstash.com/docs/redis/overall/rediscompatibility](https://upstash.com/docs/redis/overall/rediscompatibility)).
- **Vercel & Cloudflare:** Fastify no Vercel ([vercel.com/docs/frameworks/backend/fastify](https://vercel.com/docs/frameworks/backend/fastify)), Node 24 no Vercel ([vercel.com/docs/functions/runtimes/node-js/node-js-versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)), planos Vercel ([vercel.com/pricing](https://vercel.com/pricing)), Cloudflare Workers Static Assets ([developers.cloudflare.com/workers/static-assets](https://developers.cloudflare.com/workers/static-assets/)) e preços Workers ([developers.cloudflare.com/workers/platform/pricing](https://developers.cloudflare.com/workers/platform/pricing/)).
- **Coolify & Hetzner:** requisitos e instalação Coolify ([coolify.io/docs/get-started/installation](https://coolify.io/docs/get-started/installation)), proxy Traefik ([coolify.io/docs/knowledge-base/proxy/traefik/overview](https://coolify.io/docs/knowledge-base/proxy/traefik/overview)) e planos Hetzner Cloud ([hetzner.com/cloud](https://www.hetzner.com/cloud/)).

---

## 2. Roteamento de Cookies `SameSite=Strict`/`Lax` e Public Suffix List

Este é um ponto crítico da arquitetura do RickFlix porque [`server/src/http/session.ts`](../../server/src/http/session.ts) emite o cookie `rickflix_session` com `httpOnly: true`, `sameSite: 'strict'`, `path: '/api'` e `secure: true` em produção.

### 2.1 Armadilha dos Domínios Padrão de PaaS (Public Suffix List)
Os navegadores determinam se duas origens são *same-site* ou *cross-site* consultando a **Public Suffix List (PSL)** ([publicsuffix.org](https://publicsuffix.org/), [web.dev/articles/same-site-same-origin](https://web.dev/articles/same-site-same-origin)). Em consulta direta ao arquivo oficial `public_suffix_list.dat` ([publicsuffix.org/list/public_suffix_list.dat](https://publicsuffix.org/list/public_suffix_list.dat)), todos os domínios padrão abaixo constam como sufixos públicos:

- `fly.dev`
- `onrender.com`
- `pages.dev`
- `up.railway.app`
- `vercel.app`
- `workers.dev`

**Impacto prático:** Se o frontend rodar em `rickflix-web.up.railway.app` e o backend em `rickflix-api.up.railway.app` (ou qualquer par equivalente nos provedores acima), o navegador classifica a chamada `fetch(..., { credentials: 'include' })` como **cross-site**. Tanto `SameSite=Strict` quanto `SameSite=Lax` **bloqueiam o envio do cookie de sessão** nesse cenário ([MDN HTTP Cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies)).

### 2.2 Padrões Recomendados para Garantir Same-Site / Same-Origin
1. **Opção 1 — Proxy reverso `/api/*` na mesma origem (preferida):**
   - Frontend e API respondem sob o mesmo host (ex.: `https://rickflix.com.br` serve a SPA e encaminha `/api/*` para o Fastify).
   - Funciona via Cloudflare Workers (`run_worker_first` apenas em `/api/*`, mantendo assets estáticos grátis), Render Static Site Proxy Rewrite, Vercel `rewrites` ou Traefik/Caddy no Coolify.
   - **Vantagens:** requisição vira **same-origin** (elimina preflight `OPTIONS` de CORS, simplifica CSP/cookies e evita problemas com bloqueadores de cookies de terceiros).
   - **Atenção:** configurar `TRUST_PROXY` no Fastify com a contagem exata de saltos (nunca `true`), como já documentado em `server/README.md`.
2. **Opção 2 — Domínio customizado com subdomínios irmãos:**
   - Ex.: `https://rickflix.com.br` (ou `app.rickflix.com.br`) e `https://api.rickflix.com.br`, configurando `CORS_ORIGIN` exato no Fastify.
   - Como ambos compartilham o mesmo eTLD+1 (`rickflix.com.br`), o navegador trata as chamadas como **same-site** e envia cookies `SameSite=Strict` e `SameSite=Lax` normalmente.

### 2.3 Impacto do OAuth sobre `SameSite=Strict`
A V1 do RickFlix prevê autenticação de **Usuários** via provedores externos (OAuth). Segundo a documentação da MDN ([MDN HTTP Cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies)):
- `SameSite=Strict` **não** envia cookies em navegações `GET` top-level vindas de outro site — exatamente o que ocorre no callback de retorno do provedor OAuth para o RickFlix.
- `SameSite=Lax` **envia** o cookie em navegações `GET` top-level (como o redirect do provedor OAuth), mas continua bloqueando sub-requisições e mutações cross-site (`POST`/`PUT`/`DELETE`).

**Conclusão para o backend:** Cookies usados no handshake OAuth (`state`/PKCE) precisam obrigatoriamente de `SameSite=Lax`; o cookie de sessão `rickflix_session` também deve migrar para `SameSite=Lax` quando o fluxo OAuth entrar (ou manter `Strict` apenas se o retorno OAuth pousar em rota intermediária que inicia sessão antes do redirect interno), preservando a proteção contra CSRF já reforçada pelo parser exclusivo de `application/json` e `CORS_ORIGIN` restrito em `server/src/app.ts`.

---

## 3. Acesso a Dados PostgreSQL e Migrações em TypeScript (Fastify 5 + Node 24)

### 3.1 Aderência ao Padrão Atual do Repositório
Hoje o servidor usa uma camada de repositórios limpa e desacoplada em [`server/src/repositories/interfaces.ts`](../../server/src/repositories/interfaces.ts) (`MemberRepository`, `SessionRepository`, `WorkRepository`, `ReviewRepository`, `WatchlistRepository`) com objetos de domínio planos (`server/src/domain/types.ts`).

**Mudança estrutural obrigatória ao sair de `node:sqlite`:** Os métodos em `interfaces.ts` hoje são síncronos porque usam `DatabaseSync`. Independentemente da biblioteca escolhida para PostgreSQL, todos os métodos dos repositórios (e chamadas em `AuthService` e `CatalogService`) passarão a retornar `Promise<T>`. As rotas Fastify já são funções `async`.

O schema atual (`server/src/db/database.ts`) já usa recursos relacionais explícitos que crescerão na V1 (**Threads**, respostas, **Upvotes**, **Círculos**, **Spoilers**, contas OAuth):
- `CHECK` constraints (`rating BETWEEN 1 AND 5`, `(source IS NULL) = (external_id IS NULL)`).
- Upserts atômicos com `ON CONFLICT (...) DO NOTHING` e `ON CONFLICT (...) DO UPDATE`.
- Unicidade case-insensitive de `handle` (no Postgres: extensão `citext` ou índice único funcional `LOWER(handle)`).

### 3.2 Comparativo das Ferramentas

| Critério | **Drizzle ORM + Drizzle Kit (`pg`)** | **Kysely + `pg` (+ `kysely-codegen`)** | **Prisma 7 + `@prisma/adapter-pg`** | **`pg` puro + `node-pg-migrate`** |
| --- | --- | --- | --- | --- |
| **Type-safety** | **Excelente** — schema em TypeScript é a fonte única; tipos de `SELECT`, `INSERT`, `JOIN` e projeções parciais inferidos em compile-time | **Excelente** — query builder SQL 100% tipado; excelente em CTEs, subqueries e agregações complexas | **Excelente** — cliente tipado gerado a partir de `schema.prisma` | **Baixa** — `query<Row>()` depende de casts manuais (`toWork(row)`), vulnerável a drift entre SQL e TS |
| **Bundle / Cold Start** | **Mínimo:** 0 dependências runtime no `drizzle-orm` (~7,4 KB min+gzip) + `pg` | **Mínimo:** 0 dependências runtime no `kysely` + `pg` | **Muito melhor na v7:** cliente TS/WASM sem binário Rust (~90% menor que v6, ~1,6 MB core + adapter `pg`), mas ainda maior que Drizzle/Kysely | **Mínimo:** apenas `pg` |
| **Node 24 + ESM** | Totalmente compatível (`drizzle-orm/node-postgres`) | Totalmente compatível (`PostgresDialect` + `pg`) | Totalmente compatível (Prisma 7 exige Node >= 20.19, ESM-first) | Totalmente compatível (`node-pg-migrate` exige Node >= 22.12 e Postgres >= 14) |
| **Workflow de Migrações** | `drizzle-kit generate` gera `.sql` revisáveis em PR; `drizzle-kit migrate` aplica via CLI ou código; `drizzle-kit push` para prototipação local | `Migrator` embutido com arquivos TS/SQL escritos manualmente; exige rodar migrações + `kysely-codegen` contra Postgres ativo para atualizar tipos | `prisma migrate dev/deploy` muito maduro e automatizado; gera `.sql` versionáveis + exige `prisma generate` no build/CI | Arquivos JS/TS/SQL via `node-pg-migrate up/down`; controle total do SQL sem codegen |
| **Encaixe com `server/src/repositories/`** | **Ótimo:** `onConflictDoNothing` / `onConflictDoUpdate` mapeiam 1:1 os repositórios atuais; retorna objetos planos fáceis de mapear para tipos de domínio | **Ótimo:** praticamente tradução tipada do SQL já escrito em `sqlite-repositories.ts`; brilha em rankings de **Threads** por **Upvotes** | **Regular:** introduz DSL própria (`schema.prisma`), cliente gerado em `src/generated/prisma`, menos natural para `CHECK` constraints complexas e índices funcionais | **Bom no curto prazo, frágil na V1:** preserva estilo atual, mas perde checagem estática quando **Threads**, **Upvotes** e **Círculos** multiplicarem queries |

### 3.3 Recomendação de Acesso a Dados
1. **Primeira escolha — `drizzle-orm` + `drizzle-kit` + `pg`:** Melhor equilíbrio para o RickFlix. Mantém o código 100% em TypeScript sem etapa obrigatória de `generate` para compilar código (diferente do Prisma) e sem precisar de um banco de dados rodando apenas para regenerar tipos (diferente do `kysely-codegen`), gera migrações `.sql` transparentes e auditáveis em Git, suporta nativamente `ON CONFLICT`, transações e SQL bruto escapável (`sql\`...\``) quando consultas de ranking de **Threads** ou filtros por **Círculo** exigirem SQL específico do PostgreSQL.
2. **Segunda escolha — `kysely` + `pg`:** Recomendável se o time preferir escrever migrações em SQL/TS explícito sem camada de ORM e priorizar composição avançada de queries SQL.
3. **Estratégia de testes:** Manter os testes unitários de serviço rápidos usando repositórios em memória ou fakes, e rodar a suíte de integração dos repositórios PostgreSQL contra um container Postgres local / service container no GitHub Actions executando as mesmas migrações SQL de produção.

### 3.4 Fontes Primárias da Seção 3
- **Drizzle ORM & Drizzle Kit:** visão geral e arquitetura sem dependências ([orm.drizzle.team/docs/overview](https://orm.drizzle.team/docs/overview)), guia PostgreSQL com `node-postgres` ([orm.drizzle.team/docs/get-started/postgresql-new](https://orm.drizzle.team/docs/get-started/postgresql-new)) e workflow de migrações `generate`/`migrate`/`push` ([orm.drizzle.team/docs/migrations](https://orm.drizzle.team/docs/migrations)).
- **Kysely:** introdução e dialeto PostgreSQL ([kysely.dev/docs/intro](https://kysely.dev/docs/intro)), sistema `Migrator` ([kysely.dev/docs/migrations](https://kysely.dev/docs/migrations)) e `kysely-codegen` ([github.com/RobinBlomberg/kysely-codegen](https://github.com/RobinBlomberg/kysely-codegen)).
- **Prisma 7:** arquitetura Rust-free, redução de bundle, ESM-first, suporte Node >= 20.19 / 24 e driver adapters obrigatórios (`@prisma/adapter-pg`) ([prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)).
- **`node-postgres` & `node-pg-migrate`:** documentação oficial `pg` ([node-postgres.com](https://node-postgres.com/)) e documentação oficial `node-pg-migrate` com requisitos Node >= 22.12 e Postgres >= 14 ([salsita.github.io/node-pg-migrate](https://salsita.github.io/node-pg-migrate/)).

---

## 4. Cliente Redis para Node 24 e Encaixe no Ecossistema Fastify 5

### 4.1 Usos Previstos no RickFlix V1
1. **Rate limiting distribuído:** `server/package.json` já inclui `@fastify/rate-limit` (`^11.3.0`), configurado em `server/src/app.ts` com limite global (120 req/min), buscas externas (30 req/min) e tentativas de autenticação (10/15 min). Com múltiplas instâncias ou reinícios, o store em memória perde estado; Redis centraliza os contadores.
2. **Cache de provedores externos e leituras quentes:** Cache com TTL para resultados de busca TMDB/RAWG (economiza cota e reduz latência) e para agregações de **Obras** / destaques de **Threads**.
3. **Cache ou store de sessões (opcional):** O hook `onRequest` em `server/src/app.ts` valida `rickflix_session` em toda requisição. Armazenar sessões no Redis (com TTL) ou usar cache read-through reduz drasticamente consultas ao PostgreSQL, especialmente se o Postgres escalar a zero ou operar sob plano econômico.

### 4.2 Comparativo dos Clientes Redis (Node 24)

| Critério | **`ioredis`** | **`redis` (`node-redis`)** | **`@upstash/redis` (HTTP/REST)** |
| --- | --- | --- | --- |
| **Protocolo** | TCP persistente (`redis://`, `rediss://`) | TCP persistente (`redis://`, `rediss://`) | HTTP/HTTPS stateless (`fetch`) |
| **Compatibilidade Node 24** | Sim (v6+ suporta Node >= 20) | Sim (suporte ativo LTS) | Sim (usa `fetch` padrão) |
| **Manutenção** | Comunidade / *best-effort* (estável, ritmo menor para recursos novos do Redis Stack) | Oficial e ativamente mantido pela Redis Inc. | Oficial e ativamente mantido pela Upstash |
| **Integração com `@fastify/rate-limit`** | **Nativa (drop-in):** basta passar `redis: client` na opção do plugin | **Não nativa:** exige implementar e manter um `Custom Store` (`incr`/`read`/`decr` + TTL atômico) | **Não nativa:** exige `Custom Store` próprio ou trocar pelo pacote `@upstash/ratelimit` |
| **Integração com `@fastify/redis`** | **Nativa:** `@fastify/redis` usa `ioredis` internamente | Não suportado pelo `@fastify/redis` | Não suportado pelo `@fastify/redis` |
| **Portabilidade de provedor** | **Total:** funciona com Upstash (via endpoint TCP `rediss://`), Railway Redis, Render Key Value (Valkey), Fly Upstash e Redis local em Docker | **Total** (qualquer Redis/Valkey TCP) | **Acoplado ao Upstash REST** (exige proxy local como SRH para testes offline) |
| **Melhor cenário** | Servidor Fastify long-lived em container/VM (Fly.io, Railway, Render, Coolify) | Aplicações fora do ecossistema de plugins Fastify ou que precisem de módulos Redis Stack mais recentes | Funções serverless/edge efêmeras (Vercel Functions / Cloudflare Workers) onde sockets TCP persistentes são problemáticos |

### 4.3 Recomendação de Cliente Redis e Boas Práticas de Resiliência
- **Escolha recomendada (para Fastify em container/VM):** **`ioredis`** conectado via `rediss://` (TLS). Elimina código de cola com `@fastify/rate-limit`, funciona diretamente com `@fastify/redis` e mantém 100% de portabilidade entre Upstash TCP, Railway, Render Key Value (Valkey) e Docker local.
- **Exceção:** Se a decisão de hospedagem escolher **Vercel Functions (serverless)** para o backend Fastify, preferir **`@upstash/redis` (HTTP)** para evitar exaustão de conexões TCP entre invocações efêmeras.
- **Boas práticas obrigatórias no `@fastify/rate-limit` com `ioredis`:**
  - Configurar `connectTimeout` baixo (ex.: `500 ms`) e `maxRetriesPerRequest: 1` no `ioredis` dedicado ao rate-limit para evitar que quedas do Redis travem requisições HTTP.
  - Habilitar `skipOnError: true` no `@fastify/rate-limit` (fail-open em indisponibilidade temporária do cache) e usar `nameSpace` dedicado (ex.: `rickflix:rl:`) para isolar chaves de rate-limit das chaves de cache de buscas TMDB/RAWG.
  - Em provedores com Redis/Valkey volátil (ex.: Render Key Value Free) ou com políticas de despejo (`allkeys-lru`), **não** usar Redis como fonte única de dados duráveis; manter sessões duráveis ou auditáveis no PostgreSQL (ou tratar misses de cache de forma transparente).

### 4.4 Fontes Primárias da Seção 4
- **`@fastify/rate-limit`:** suporte nativo a `ioredis`, opção `skipOnError` e interface de `Custom Store` ([github.com/fastify/fastify-rate-limit](https://github.com/fastify/fastify-rate-limit)).
- **`@fastify/redis`:** plugin oficial Fastify baseado em `ioredis` ([github.com/fastify/fastify-redis](https://github.com/fastify/fastify-redis)).
- **`ioredis`:** repositório oficial, status de manutenção e compatibilidade Node ([github.com/redis/ioredis](https://github.com/redis/ioredis)).
- **`node-redis`:** cliente oficial mantido pela Redis Inc. ([github.com/redis/node-redis](https://github.com/redis/node-redis)).
- **`@upstash/redis`:** cliente HTTP/REST oficial e comparação TCP vs REST ([github.com/upstash/redis-js](https://github.com/upstash/redis-js), [upstash.com/docs/redis/sdks/ts/overview](https://upstash.com/docs/redis/sdks/ts/overview)).

---

## 5. Síntese de Decisão para o `/wayfinder`

Para fechar a arquitetura de V1 sem over-engineering e com custo inicial próximo de $0–$5/mês:

1. **Hospedagem — Escolher entre dois caminhos claros:**
   - **Caminho A (Menor latência no Brasil + menor custo inicial):** Frontend React/Vite em **Cloudflare Workers Static Assets** ($0) + Fastify 5/Node 24 no **Fly.io `gru`** (~$2–$4/mês) + **Neon Postgres `aws-sa-east-1`** ($0 Free → Launch PAYG) + **Upstash Redis `sa-east-1`** ($0 Free → PAYG via TCP `rediss://`).
   - **Caminho B (Menor complexidade operacional / painel único):** **Railway Hobby** ($5/mês com crédito) hospedando SPA + Fastify + Postgres + Redis na mesma rede privada (em US East, aceitando ~110–140 ms extras de latência a partir do Brasil).
2. **Cookies & Domínio:** Registrar/usar um **domínio customizado** (ou proxy `/api/*` na mesma origem) desde o primeiro deploy público — nunca depender de pares de subdomínios padrão listados na Public Suffix List — e ajustar o cookie de sessão/OAuth para `SameSite=Lax` quando o login OAuth for introduzido.
3. **Banco de Dados & Migrações:** Adotar **`drizzle-orm` + `drizzle-kit` + `pg`** e evoluir `server/src/repositories/interfaces.ts` para métodos `async`, gerando migrações `.sql` versionadas em Git.
4. **Redis:** Adotar **`ioredis`** sobre TCP/TLS (`rediss://`) para reutilizar a integração nativa do `@fastify/rate-limit`, cache de buscas TMDB/RAWG e (opcionalmente) cache de sessões.
