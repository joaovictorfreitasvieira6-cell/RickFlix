# Pesquisa: Autenticação OAuth 2.0 / OIDC no Fastify 5 com Sessões em Cookie `HttpOnly`

- **Ticket:** `#6` (`wayfinder:research`)
- **Stack alvo:** Fastify 5 (`^5.12.8`), Node.js 24 (`>=24`), TypeScript, Zod 4, PostgreSQL (banco principal), Redis (cache / estado efêmero)
- **Provedores alvo:** Google (OIDC), Discord (OAuth 2.0), GitHub (OAuth 2.0)
- **Ponto de partida no repositório:** `server/src/services/auth-service.ts`, `server/src/http/routes/auth-routes.ts`, `server/src/http/session.ts`

---

## Resumo Executivo (Recomendação)

1. **Biblioteca OAuth / OIDC:** Adotar **`openid-client` v6** (`6.9.1`, apoiado em `oauth4webapi` e `jose`), mantendo o gerenciamento próprio de sessões já existente no `AuthService` (tokens opacos de 256 bits com armazenamento apenas do hash SHA-256).
   - **`arctic` (`3.7.0`) está oficialmente depreciado desde julho de 2026** e deve ser descartado.
   - **`@fastify/oauth2` (`8.3.2`)** funciona no Fastify 5 com PKCE `S256` e `__Host-` cookies, mas encapsula `simple-oauth2` (CJS) e **não valida assinatura/claims de `id_token` OIDC** (JWKS, `nonce`, `iss`, `aud`).
   - **`better-auth` (`1.7.30`)** é viável caso o produto queira terceirizar toda a camada de autenticação (MFA, passkeys, organizações), mas introduz acoplamento alto (adaptador manual Fastify ↔ Web Fetch `Request`/`Response`, ~17 dependências, CLI/tabelas próprias) e substitui o `AuthService` enxuto já testado no RickFlix.
2. **Vinculação multi-provedor e e-mail:** Identificar vínculos externos pela chave única imutável `(provider, provider_user_id)` em tabela separada (`oauth_identities`), **nunca** usar e-mail como chave primária e **desabilitar auto-vinculação implícita por e-mail** no login. Novos provedores devem ser vinculados explicitamente por um **Usuário** já autenticado (prevenção de account takeover via e-mail não verificado ou pré-sequestro).
3. **Onboarding de `handle` único:** Usar um token efêmero de pré-cadastro no Redis (TTL curto, ex.: 15 min) ou flag de onboarding pendente até que o **Usuário** escolha um `handle` único validado em `UNIQUE (LOWER(handle))`, bloqueando escrita em **Reviews**, **Threads**, **Upvotes**, **Watchlist** e **Círculos** antes da conclusão.
4. **Cookies e `SameSite`:**
   - Cookies efêmeros de OAuth (`state`, PKCE `code_verifier`, `nonce`) **devem usar `SameSite=Lax`** (nunca `Strict`, pois a RFC 6265bis impede o envio de cookies `Strict` no redirecionamento cross-site do provedor OAuth).
   - Migrar o cookie de sessão do **Usuário** de `SameSite=Strict` para **`SameSite=Lax`** com defesa em profundidade contra CSRF: zero mutações em `GET`, validação de Fetch Metadata (`Sec-Fetch-Site`) + fallback `Origin`, manutenção da exigência de `application/json`, prefixo `__Host-` quando possível e rotação de session ID após login/vinculação.
5. **Armazenamento de sessões (PostgreSQL vs. Redis):**
   - **Redis** para estado efêmero de OAuth (`state`/PKCE/nonce/onboarding) com consumo atômico de uso único (`GETDEL`) e rate limiting distribuído.
   - **PostgreSQL** como fonte de verdade durável das sessões do **Usuário** (com hash SHA-256 e renovação em janela deslizante), opcionalmente acelerado por cache read-through no Redis invalidado no logout/revogação.

---

## 1. Comparativo de Bibliotecas para Fastify 5 + Node 24

### Tabela Comparativa

| Critério | `openid-client` v6 (`6.9.1`) | `@fastify/oauth2` (`8.3.2`) | `better-auth` (`1.7.30`) | `arctic` (`3.7.0`) |
| --- | --- | --- | --- | --- |
| **Status de manutenção** | Ativo; certificado OpenID (Basic, FAPI 1.0/2.0) | Ativo (org oficial Fastify) | Ativo | **Depreciado (jul/2026)** |
| **Dependências diretas** | 2 (`oauth4webapi`, `jose`) | 3 (`simple-oauth2`, `fastify-plugin`, `@fastify/cookie`) | 17 (inclui Kysely, `better-call`, adaptadores de DB, telemetria) | 3 (`@oslojs/*`) — pacote encerrado |
| **ESM / Web APIs / Node 24** | ESM nativo, Web Fetch + Web Crypto | CJS (`type: commonjs`), HTTP legado via `simple-oauth2` | ESM, Web Fetch (`Request`/`Response`) | ESM, Web Fetch (sem suporte) |
| **Google OIDC (`id_token` + JWKS)** | Sim, completo (`discovery()` + verificação JWKS/claims/`nonce`) | Não valida `id_token` (apenas troca código e opcionalmente `userinfo`) | Sim, embutido | Decodificava JWT sem gestão completa OIDC |
| **GitHub / Discord (OAuth 2.0 puro)** | Sim, via `new Configuration(serverMetadata, ...)` | Sim, presets embutidos (`GITHUB_CONFIGURATION`, `DISCORD_CONFIGURATION`) | Sim, provedores sociais embutidos | Possuía classes por provedor |
| **PKCE (`S256`) + `state` + `iss` (RFC 9207)** | Sim, suporte de primeira classe a PKCE, `state`, `nonce` e validação `iss` | PKCE `S256` e `state` em cookie; sem validação nativa de `iss`/OIDC | Sim, gerenciado internamente | Suportava PKCE/state |
| **Integração com Fastify 5** | Direta em rotas/serviços Fastify (sem middleware wrapper) | Plugin nativo Fastify 5 + `@fastify/cookie` | Rota catch-all `/api/auth/*` com ponte manual `FastifyRequest` ↔ Web `Request` | Direta (porém depreciado) |
| **Aderência ao `AuthService` atual** | **Alta** — preserva sessão opaca SHA-256, repositórios e domínio | **Alta** — preserva sessão própria, mas exige código extra para OIDC | **Baixa** — substitui `AuthService`, schema e ciclo de sessão | N/A (descartado) |

### Análise Detalhada por Opção

#### 1.1 `openid-client` v6 (e `oauth4webapi`) — Recomendada
- **Evidência primária:** O `openid-client` `6.9.1` é mantido por Filip Skokan (`panva`), tem apenas `oauth4webapi` (`3.8.9`, zero dependências) e `jose` (`^6.3.0`) como dependências, distribui ESM nativo com tipos TypeScript completos e é certificado pela OpenID Foundation para os perfis Basic, FAPI 1.0 e FAPI 2.0 ([`panva/openid-client` README](https://github.com/panva/openid-client), [`package.json`](https://github.com/panva/openid-client/blob/main/package.json), [`panva/oauth4webapi`](https://github.com/panva/oauth4webapi)).
- **Cobertura para Google, Discord e GitHub:**
  - Para **Google**, `client.discovery(new URL('https://accounts.google.com'), clientId, clientSecret)` lê o documento de descoberta OIDC automaticamente e `authorizationCodeGrant(..., { pkceCodeVerifier, expectedNonce, idTokenExpected: true })` valida assinatura JWKS, `iss`, `aud`, `exp`, `nonce` e expõe `tokens.claims()` com `sub`, `email` e `email_verified` ([exemplo OIDC oficial](https://github.com/panva/openid-client/blob/main/examples/oidc.ts)).
  - Para **Discord** e **GitHub** (que não usam OIDC discovery completo), a classe `new client.Configuration(serverMetadata, clientId, clientSecret)` permite declarar os endpoints manualmente e usar os mesmos helpers de PKCE `S256`, `state`, `authorizationCodeGrant` e `fetchProtectedResource` ([documentação `Configuration`](https://github.com/panva/openid-client/blob/main/docs/classes/Configuration.md), [exemplo OAuth 2.0 oficial](https://github.com/panva/openid-client/blob/main/examples/oauth.ts)).
  - **Detalhe técnico do GitHub:** o token endpoint do GitHub (`https://github.com/login/oauth/access_token`) retorna form-urlencoded por padrão se o cabeçalho `Accept: application/json` não for enviado; com `openid-client` v6 / `oauth4webapi`, basta configurar `customFetch` ou incluir `Accept: application/json` para garantir resposta JSON conforme a especificação OAuth 2.0 ([GitHub Authorizing OAuth Apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)).
- **Encaixe no RickFlix:** mantém o padrão hexagonal de `server/src/services/auth-service.ts`, isolando cada provedor atrás de um adaptador pequeno (`OAuthProvider`) testável com fixtures offline (como já feito para TMDB/RAWG), sem acoplar o domínio ou o banco a um framework de auth.

#### 1.2 `@fastify/oauth2` (`8.3.2`) — Alternativa simples, mas incompleta para OIDC
- **Evidência primária:** Plugin oficial do ecossistema Fastify testado com Fastify 5 (`^5.6.2`) e `@fastify/cookie` (`^11.0.2`), que encapsula `simple-oauth2` (`^5.1.0`) ([`fastify/fastify-oauth2` `package.json`](https://github.com/fastify/fastify-oauth2/blob/main/package.json)).
- **Pontos fortes:**
  - Inclui presets prontos `GOOGLE_CONFIGURATION`, `GITHUB_CONFIGURATION` e `DISCORD_CONFIGURATION` ([`index.js`](https://github.com/fastify/fastify-oauth2/blob/main/index.js)).
  - Gera e valida `state` e PKCE (`S256`) usando cookies `HttpOnly; SameSite=Lax; Path=/` por padrão, com opção `hostPrefixedCookies: true` para emitir `__Host-oauth2-redirect-state` e `__Host-oauth2-code-verifier` e mitigar cookie tossing de subdomínios ([README `@fastify/oauth2`](https://github.com/fastify/fastify-oauth2)).
- **Limitações relevantes para o RickFlix:**
  - **Sem verificação de `id_token` OIDC:** o código-fonte não verifica assinaturas JWKS nem `nonce`/`aud`/`iss` de tokens OIDC — oferece apenas troca de código e chamada HTTP opcional ao `userinfo_endpoint` (que só funciona quando `discovery` está habilitado) ([`index.js`](https://github.com/fastify/fastify-oauth2/blob/main/index.js)).
  - **Colisão de cookies entre múltiplos provedores:** múltiplos registros compartilham os nomes padrão `oauth2-redirect-state` e `oauth2-code-verifier`, obrigando a configurar `redirectStateCookieName` e `verifierCookieName` exclusivos para cada provedor caso um **Usuário** abra fluxos paralelos ([README `@fastify/oauth2`](https://github.com/fastify/fastify-oauth2)).
  - **Dependência CJS (`simple-oauth2`)** em vez de Web APIs nativas do Node 24.

#### 1.3 `arctic` (`3.7.0`) — Descartada por depreciação oficial
- **Evidência primária:** Em **29 de julho de 2026**, o autor Pilcrow depreciou oficialmente o pacote `arctic` no npm (`"Package no longer supported"`) e no repositório GitHub ([`pilcrowonpaper/arctic` README](https://github.com/pilcrowonpaper/arctic), [anúncio oficial de depreciação](https://pilcrowonpaper.com/blog/18)).
- O próprio autor passou a apontar desenvolvedores para o *Auth Book* ([`auth.pilcrowonpaper.com`](https://auth.pilcrowonpaper.com/)) e exemplos diretos por provedor. Adotar um pacote já depreciado criaria dívida técnica imediata na V1.

#### 1.4 `better-auth` (`1.7.30`) — Bateria completa com alto custo de acoplamento
- **Evidência primária:** Suporta Fastify via rota catch-all `/api/auth/*` convertendo `FastifyRequest` em Web Fetch `Request` (`fromNodeHeaders`), suporta PostgreSQL (`pg`/Kysely/Drizzle/Prisma), Redis via `secondaryStorage` e account linking configurável (`accountLinking.enabled`, `trustedProviders`, `disableImplicitLinking`, `linkSocial`) ([Better Auth Fastify Integration](https://www.better-auth.com/docs/integrations/fastify), [Database & Secondary Storage](https://www.better-auth.com/docs/concepts/database), [Users & Accounts](https://www.better-auth.com/docs/concepts/users-accounts)).
- **Trade-offs para o RickFlix:**
  - Impõe schema próprio (`user`, `session`, `account`, `verification`) gerenciado pela CLI `npx auth migrate` e adaptador Kysely/ORM, conflitando com a proposta enxuta do servidor atual e exigindo mapear/estender `additionalFields` para o `handle` e o vocabulário de **Usuário**.
  - A ponte oficial do Fastify usa `response.headers.forEach((value, key) => reply.header(key, value))`, o que exige atenção especial a múltiplos headers `Set-Cookie` (em Node Fetch, múltiplos `Set-Cookie` devem ser lidos com `response.headers.getSetCookie()` para não sobrescrever o cookie anterior em `reply.header`).
  - Por padrão, `GET /get-session` atualiza a sessão no banco (exigindo `deferSessionRefresh: true` em arquiteturas com réplicas de leitura) ([Session Management](https://www.better-auth.com/docs/concepts/session-management)).
  - **Quando reconsiderar:** apenas se o roadmap V2 exigir rapidamente MFA (TOTP), Passkeys/WebAuthn, magic links, e-mail/senha e gestão multi-tenant sem querer manter esses fluxos manualmente. Para OAuth social (Google/Discord/GitHub) + sessão opaca `HttpOnly`, `openid-client` v6 entrega menos superfície de risco e mais controle.

---

## 2. Vinculação Multi-Provedor, E-mail Verificado e Onboarding de `handle`

### 2.1 Particularidades dos Provedores Alvo (Fontes Oficiais)

| Provedor | Protocolo | ID imutável | Scopes mínimos | Campo de e-mail e verificação | PKCE (`S256`) |
| --- | --- | --- | --- | --- | --- |
| **Google** | OIDC 1.0 | `sub` no `id_token` | `openid email profile` | `email` + `email_verified` (boolean) no `id_token` verificado via JWKS ([Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect), [Discovery](https://accounts.google.com/.well-known/openid-configuration)) | Sim (`S256`) |
| **Discord** | OAuth 2.0 (+ `iss` RFC 9207) | `id` (snowflake) em `GET /users/@me` | `identify email` | `email` (`?string`, pode ser `null`) + `verified` (`boolean`, pode ser `false`) apenas com scope `email` ([Discord OAuth2](https://docs.discord.com/developers/docs/topics/oauth2), [Discord User Object](https://docs.discord.com/developers/docs/resources/user)) | Sim (`S256`) |
| **GitHub** | OAuth 2.0 | `id` (inteiro imutável) em `GET /user` | `read:user user:email` | `GET /user` pode retornar `email: null` se privado; exigir `GET /user/emails` e filtrar `primary === true && verified === true` ([GitHub OAuth Apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps), [GitHub User Emails API](https://docs.github.com/en/rest/users/emails)) | Sim (`S256`) |

**Ponto crítico sobre identificadores:**
- A documentação oficial do Google alerta explicitamente para **nunca usar o e-mail como chave primária**, pois e-mails podem mudar; sempre indexar por `(issuer/provider, sub)` ([Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect)).
- O mesmo vale para Discord (`username` pode mudar) e GitHub (`login` pode mudar): a chave composta imutável deve ser `(provider, provider_user_id)` em uma tabela `user_oauth_identities` com `UNIQUE (provider, provider_user_id)` e `FOREIGN KEY (user_id) REFERENCES users(id)`.

### 2.2 Prevenção de Account Takeover na Vinculação Multi-Provedor

Segundo o [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) e as diretrizes do [The Copenhagen Book — OAuth](https://copenhagen.pilcrowonpaper.com/oauth):

1. **Nunca vincular automaticamente por e-mail não verificado:**
   - Um atacante pode criar uma conta no Discord ou adicionar um e-mail secundário não verificado no GitHub com o endereço da vítima. Se a aplicação fizer *match* apenas por `email` sem verificar `verified === true`, o atacante assume o **Usuário** da vítima (*account takeover* / *pre-account hijacking*).
2. **Padrão recomendado para a V1 — Vinculação Explícita Autenticada (sem auto-linking implícito):**
   - Ao concluir o callback OAuth:
     1. Buscar `(provider, provider_user_id)` em `user_oauth_identities`. Se existir, autenticar esse **Usuário** diretamente.
     2. Se o fluxo foi iniciado como **vinculação** por um **Usuário** já autenticado (amarrado ao `state` server-side + sessão ativa válida): inserir o novo registro em `user_oauth_identities` para esse `user_id` (rejeitando com `409 Conflict` se `(provider, provider_user_id)` já pertencer a outro **Usuário**).
     3. Se o fluxo foi iniciado como **login/cadastro** e `(provider, provider_user_id)` não existe, mas o e-mail verificado retornado já pertence a um **Usuário** existente: **não mesclar silenciosamente**. Retornar erro amigável orientando o **Usuário** a entrar pelo provedor já cadastrado e vincular o novo provedor em Configurações.
   - Esse modelo segue diretamente a recomendação da OWASP de exigir sessão autenticada ativa antes de adicionar ou remover identidades federadas ([OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)).
3. **Caso optem futuramente por auto-linking por conveniência:**
   - Só pode ocorrer se **ambos** os registros tiverem `email_verified = true` por provedores confiáveis (Google `email_verified === true`, GitHub `primary && verified`, Discord `verified === true`), e **nunca** deve mesclar com e-mail não verificado ou **Usuário** criado via `INVITE_CODE` cujo e-mail não tenha sido provado. Mesmo assim, vinculação explícita é mais segura e elimina ambiguidades.
4. **Proteção contra lockout ao desvincular:**
   - Antes de remover um vínculo em `user_oauth_identities`, verificar dentro de uma transação PostgreSQL se resta ao menos 1 outro provedor OAuth vinculado (ou credencial de senha ativa, caso conviva durante a transição do `INVITE_CODE`).

### 2.3 Onboarding para Escolha de `handle` Único

Como nenhum dos três provedores garante um `handle` único válido para o RickFlix (Google não possui `handle`; `username` do Discord e `login` do GitHub podem colidir com **Usuários** existentes), há dois padrões limpos:

1. **Token efêmero de pré-cadastro no Redis (Recomendado):**
   - No callback de primeiro acesso, em vez de inserir um **Usuário** incompleto no PostgreSQL, o servidor grava no Redis um objeto `oauth:onboarding:<token_hash>` com TTL de 15 minutos contendo `{ provider, providerUserId, email, emailVerified, displayName, avatarUrl, suggestedHandle }`, define um cookie curto `HttpOnly; SameSite=Lax; Path=/api/auth/onboarding` e redireciona o navegador para `/onboarding` no frontend.
   - O frontend exibe o formulário de escolha de `handle` (pré-preenchido com sugestão sanitizada) e envia `POST /api/auth/onboarding` (`application/json`).
   - O servidor consome o registro do Redis de forma atômica (`GETDEL`), cria `users` + `user_oauth_identities` numa única transação PostgreSQL (garantindo unicidade por `UNIQUE (LOWER(handle))`), limpa o cookie de onboarding e emite a sessão definitiva do **Usuário**.
   - **Vantagem:** não cria registros "fantasmas" sem `handle` no PostgreSQL caso a pessoa abandone o fluxo no meio, e mantém `users.handle NOT NULL` sempre consistente para **Reviews**, **Threads**, **Círculos** e **Watchlist**.
2. **Alternativa (`handle` anulável com middleware `requireOnboardedUser`):**
   - Cria o **Usuário** imediatamente no callback com `handle = NULL` e emite sessão normal, bloqueando rotas de escrita (`403 ONBOARDING_REQUIRED`) até `POST /api/auth/onboarding`. Útil apenas se o usuário precisar navegar autenticado antes de escolher o `handle`.

---

## 3. Cookies (`SameSite=Lax` vs. `SameSite=Strict`), CSRF e Sessões (PostgreSQL vs. Redis)

### 3.1 Por que `SameSite=Strict` Quebra Fluxos OAuth (RFC 6265bis)

No servidor atual (`server/src/http/session.ts`), o cookie de sessão usa `SameSite=Strict` e `Path=/api`. Isso funciona para login via `POST /api/auth/login` same-site, mas conflita com redirecionamentos OAuth:

- Pela especificação [RFC 6265bis (draft-ietf-httpbis-rfc6265bis)](https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis), cookies com **`SameSite=Strict` não são enviados em navegações top-level cross-site** — exatamente o que ocorre quando `accounts.google.com`, `discord.com` ou `github.com` redirecionam o navegador (`302 GET`) de volta para `/api/auth/oauth/:provider/callback`.
- Já cookies com **`SameSite=Lax` são enviados** em navegações top-level cross-site com método seguro (`GET`), mas continuam bloqueados em sub-requisições cross-site (`POST`, `PUT`, `DELETE`, `fetch`, `<img>`, `<iframe>`) ([RFC 6265bis](https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis), [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#samesite-cookie-attribute)).

**Impacto concreto nos dois tipos de cookie:**

1. **Cookie efêmero de transação OAuth (`state` / PKCE binding):**
   - **Obrigatório usar `SameSite=Lax`** (nunca `Strict`). Com `SameSite=Strict`, o cookie de `state` nunca chega ao callback e 100% dos logins OAuth falham.
   - Atributos recomendados: `HttpOnly`, `Secure` (produção/HTTPS), `SameSite=Lax`, `Max-Age=600` (10 minutos), e prefixo `__Host-` em produção (`Path=/`, sem `Domain`) para impedir cookie tossing por subdomínios ([RFC 6265bis §4.1.3](https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis), [`@fastify/oauth2` README — `hostPrefixedCookies`](https://github.com/fastify/fastify-oauth2)).
2. **Cookie de sessão do `Usuário`:**
   - **Recomendação: migrar para `SameSite=Lax`** (padrão recomendado pelo [The Copenhagen Book — Sessions](https://copenhagen.pilcrowonpaper.com/sessions) e pelo [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#samesite-attribute)):
     - Mantém o **Usuário** autenticado ao abrir links externos compartilhados para uma **Obra** ou **Thread** do RickFlix.
     - Permite verificar a sessão ativa diretamente no callback ao vincular um segundo provedor OAuth (em conjunto com o `userId` gravado no estado server-side do `state`).
   - **E se o projeto insistir em manter `SameSite=Strict` na sessão?**
     - O cookie de sessão **não será enviado** no callback OAuth nem em links externos. Para vinculação de provedor, o servidor teria de confiar exclusivamente no `userId` associado ao `state` no Redis (validado pelo cookie efêmero `SameSite=Lax` de transação) e redirecionar para uma rota same-site do frontend, que então recarrega o estado autenticado. O ganho de segurança sobre `SameSite=Lax` + Fetch Metadata + `Origin` + JSON-only é marginal frente à perda de UX em links compartilhados.
   - **Nota sobre `Path=/api` vs. prefixo `__Host-`:**
     - Pela [RFC 6265bis](https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis) e pelo [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#cookie-name-prefixes), o prefixo `__Host-` exige obrigatoriamente `Secure`, sem `Domain`, **e `Path=/`**. Se a API e o frontend compartilharem a mesma origem atrás de proxy reverso (ex.: `rickflix.app` + `/api`), usar `__Host-rickflix_session` com `Path=/` protege contra subdomínios; se a API estiver em subdomínio próprio (`api.rickflix.app`) e quiser restringir o envio a `/api`, usar `__Secure-rickflix_session` com `Path=/api`.

### 3.2 Estratégia de Defesa em Profundidade contra CSRF

Como `SameSite=Lax` protege contra formulários cross-site `POST`, mas **não** substitui defesa em profundidade (ex.: navegadores antigos, mutações acidentais em `GET`, subdomínios na mesma *site boundary*), combinar as camadas recomendadas pela [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) e pela [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://datatracker.ietf.org/doc/html/rfc9700):

1. **Zero mutações via `GET`/`HEAD`:** nenhuma rota `GET` pode alterar **Review**, **Thread**, **Upvote**, **Watchlist**, **Círculo** ou vínculos OAuth. (Exceção estrita: o callback OAuth `GET /api/auth/oauth/:provider/callback`, protegido por `state` + PKCE `S256` + cookie binding).
2. **Validação de Fetch Metadata + fallback `Origin` em hook Fastify:**
   - Para todo método não seguro (`POST`, `PUT`, `PATCH`, `DELETE`):
     - Se `Sec-Fetch-Site` estiver presente, aceitar apenas `same-origin` (ou `same-site` apenas se frontend e API estiverem em subdomínios distintos sob seu controle exclusivo, validando também `Origin === CORS_ORIGIN`) e rejeitar `cross-site` com `403` ([OWASP Fetch Metadata](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#fetch-metadata-headers)).
     - Como fallback (quando `Sec-Fetch-Site` estiver ausente), exigir que o cabeçalho `Origin` coincida exatamente com o `CORS_ORIGIN` configurado ([The Copenhagen Book — CSRF](https://copenhagen.pilcrowonpaper.com/csrf)).
3. **Bloqueio de *simple requests*:** manter a regra atual da API de aceitar apenas `Content-Type: application/json` em rotas mutáveis com corpo (impedindo formulários HTML nativos sem preflight CORS) ([OWASP Disallowing Simple Content Types](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#disallowing-simple-content-types)).
4. **Hardening específico de OAuth 2.0 (RFC 9700):**
   - **PKCE `S256` obrigatório** em Google, Discord e GitHub para impedir *Authorization Code Injection* ([RFC 9700 §2.1.1 e §4.5.3.1](https://datatracker.ietf.org/doc/html/rfc9700)).
   - **`state` criptográfico** (≥ 128 bits) amarrado ao cookie efêmero `HttpOnly; SameSite=Lax` para prevenir *Login CSRF* ([RFC 9700 §4.7](https://datatracker.ietf.org/doc/html/rfc9700)).
   - **`redirect_uri` distinto e exato por provedor** (`/api/auth/oauth/google/callback`, `/discord/callback`, `/github/callback`) + validação de `iss` quando fornecido (Google e Discord) para mitigar *Mix-Up Attacks* ([RFC 9700 §4.4.2](https://datatracker.ietf.org/doc/html/rfc9700)).
   - **Rotação do token de sessão** no login e após vincular novo provedor (prevenção de *Session Fixation*, [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#session-id-life-cycle)).

### 3.3 Armazenamento de Sessões: PostgreSQL vs. Redis

O `AuthService` atual já adota um modelo sólido: token aleatório de 256 bits (`randomBytes(32).toString('base64url')`) enviado no cookie e **apenas `SHA-256(token)` armazenado no servidor**, seguindo a recomendação do [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#server-side-session-token-storage) e do [The Copenhagen Book — Sessions](https://copenhagen.pilcrowonpaper.com/sessions).

| Aspecto | PostgreSQL (fonte de verdade) | Redis (apenas em memória/TTL) | Híbrido (PG + Redis) |
| --- | --- | --- | --- |
| **Durabilidade / Eviction** | ACID; não perde sessões sob pressão de memória | Risco se política de eviction (ex.: `allkeys-lru` de cache) expulsar sessões ou sem AOF | **Alta** — PG garante durabilidade; Redis é descartável |
| **Revogação global ("sair de tudo")** | Trivial (`DELETE FROM sessions WHERE user_id = $1`) | Requer índice secundário manual (`SET` por `user_id`) sincronizado com TTLs | Trivial no PG + `DEL` das chaves cacheadas no Redis |
| **Estado efêmero OAuth (`state`/PKCE/onboarding)** | Ruim (gera escrita/limpeza desnecessária e risco de replay sem `DELETE ... RETURNING`) | **Excelente** (`SET ... EX 600` + consumo atômico `GETDEL`) | **Excelente** — Redis cuida dos tokens efêmeros |
| **Latência por requisição** | ~1 ms por `PRIMARY KEY (token_hash)` na escala V1 | Sub-milissegundo | Sub-milissegundo em cache hit; fallback seguro no PG |

**Arquitetura recomendada para a V1 do RickFlix:**
1. **Redis para dados efêmeros de curta duração:**
   - Transações OAuth (`oauth:tx:<state_hash>`, TTL 10 min, consumo único via `GETDEL`) guardando `{ provider, codeVerifier, nonce, mode: 'login' | 'link', expectedUserId?, returnTo }`.
   - Pré-cadastro de onboarding (`oauth:onboarding:<token_hash>`, TTL 15 min, `GETDEL`).
   - Backend distribuído para `@fastify/rate-limit`.
   - *Nota operacional:* se o Redis da V1 também atuar como cache de catálogo (TMDB/RAWG) com eviction LRU, evitar armazenar sessões duráveis exclusivamente nele (ou isolar políticas/instâncias).
2. **PostgreSQL como fonte de verdade de `sessions`:**
   - Tabela `sessions (token_hash TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TIMESTAMPTZ NOT NULL, expires_at TIMESTAMPTZ NOT NULL, last_seen_at TIMESTAMPTZ)` com índice em `(user_id)` e `(expires_at)`.
   - **Renovação eficiente (Sliding Window com limiar):** seguindo o [The Copenhagen Book — Sessions](https://copenhagen.pilcrowonpaper.com/sessions), usar expiração absoluta + renovação somente quando a sessão ultrapassar metade do TTL (ex.: TTL de 30 dias, estende apenas se faltarem < 15 dias), evitando um `UPDATE` no PostgreSQL a cada `GET`.
   - **Evolução opcional (Híbrido):** adicionar cache read-through no Redis (`session:<token_hash>`, TTL curto de 60–300 s) com invalidação explícita no logout/revogação se o tráfego de leitura exigir.

---

## 4. Fluxo Consolidado Proposto para o RickFlix

1. **Início do login/vinculação:**
   - Login: navegador navega (`GET /api/auth/oauth/:provider/start`) — gera `state`, PKCE `code_verifier`, `nonce` (Google) e `tx_cookie_secret`; salva no Redis (`EX 600`), define cookie efêmero `__Host-oauth_tx` (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`) com o binding, e redireciona `302` para o provedor.
   - Vinculação autenticada: frontend chama `POST /api/auth/oauth/:provider/link/start` (`application/json`, validado por sessão + Fetch Metadata/`Origin`), que grava `mode: 'link'` + `expectedUserId` no Redis, define o cookie efêmero e retorna `{ redirectUrl }` para o navegador redirecionar (evitando iniciar vínculo via `GET` simples).
2. **Callback (`GET /api/auth/oauth/:provider/callback`):**
   - Valida `state` contra o cookie efêmero e consome atomicamente no Redis (`GETDEL`); limpa o cookie efêmero.
   - Troca `code` + `code_verifier` via `openid-client` v6 (`authorizationCodeGrant`), validando `id_token` + `nonce` no Google e `iss` no Discord/Google.
   - Obtém `(provider, provider_user_id)` e e-mail **estritamente verificado** (Google `email_verified`, Discord `verified`, GitHub `/user/emails` `primary && verified`).
   - **Se `mode === 'link'`:** confirma que a sessão ativa corresponde a `expectedUserId` e vincula `(provider, provider_user_id)` ao **Usuário**; rotaciona o token de sessão.
   - **Se `mode === 'login'`:**
     - Identidade já existe → cria nova sessão no PostgreSQL, emite cookie `HttpOnly; Secure; SameSite=Lax` e redireciona para o frontend.
     - Identidade nova + e-mail verificado já existe em outro **Usuário** → rejeita auto-linking implícito e redireciona com código de erro controlado para tela de login/vinculação explícita.
     - Identidade nova + **Usuário** inexistente → grava estado de pré-cadastro no Redis (15 min), emite cookie curto de onboarding e redireciona para `/onboarding` para escolha do `handle` único.

---

## 5. Fontes Primárias

- **openid-client v6:**
  - Repositório e certificação OpenID: https://github.com/panva/openid-client
  - Metadados e dependências (`package.json`): https://github.com/panva/openid-client/blob/main/package.json
  - Classe `Configuration` (discovery e configuração manual OAuth 2.0): https://github.com/panva/openid-client/blob/main/docs/classes/Configuration.md
  - Exemplo oficial OIDC: https://github.com/panva/openid-client/blob/main/examples/oidc.ts
  - Exemplo oficial OAuth 2.0: https://github.com/panva/openid-client/blob/main/examples/oauth.ts
  - Núcleo `oauth4webapi`: https://github.com/panva/oauth4webapi
- **@fastify/oauth2:**
  - Repositório e documentação (`hostPrefixedCookies`, cookies padrão `SameSite=Lax`, colisão multi-provedor): https://github.com/fastify/fastify-oauth2
  - Dependências e suporte Fastify 5 (`package.json`): https://github.com/fastify/fastify-oauth2/blob/main/package.json
  - Implementação de presets, cookies e `userinfo` (`index.js`): https://github.com/fastify/fastify-oauth2/blob/main/index.js
- **Arctic / Pilcrow / Copenhagen Book:**
  - Repositório e aviso de depreciação (julho/2026): https://github.com/pilcrowonpaper/arctic
  - Anúncio oficial de depreciação do Arctic (29/07/2026): https://pilcrowonpaper.com/blog/18
  - Auth Book (sucessor oficial): https://auth.pilcrowonpaper.com/
  - The Copenhagen Book — OAuth: https://copenhagen.pilcrowonpaper.com/oauth
  - The Copenhagen Book — Sessions: https://copenhagen.pilcrowonpaper.com/sessions
  - The Copenhagen Book — CSRF: https://copenhagen.pilcrowonpaper.com/csrf
- **Better Auth:**
  - Repositório: https://github.com/better-auth/better-auth
  - Integração Fastify: https://www.better-auth.com/docs/integrations/fastify
  - Account Linking (`trustedProviders`, `disableImplicitLinking`, `linkSocial`): https://www.better-auth.com/docs/concepts/users-accounts
  - Gerenciamento de Sessões (`deferSessionRefresh`, expiração): https://www.better-auth.com/docs/concepts/session-management
  - Cookies: https://www.better-auth.com/docs/concepts/cookies
  - Banco de Dados e `secondaryStorage` (Redis): https://www.better-auth.com/docs/concepts/database
- **Provedores OAuth / OIDC:**
  - Google OpenID Connect (`sub`, `email_verified`, PKCE): https://developers.google.com/identity/openid-connect/openid-connect
  - Google OIDC Discovery Metadata: https://accounts.google.com/.well-known/openid-configuration
  - Discord OAuth2 (Authorization Code, PKCE `S256`, `state`, `iss`): https://docs.discord.com/developers/docs/topics/oauth2
  - Discord User Object (`id`, `email`, `verified`, scopes `identify`/`email`): https://docs.discord.com/developers/docs/resources/user
  - GitHub Authorizing OAuth Apps (PKCE `S256`, `state`, scopes): https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
  - GitHub REST API — List Email Addresses (`GET /user/emails`, `primary`, `verified`): https://docs.github.com/en/rest/users/emails
- **Especificações IETF e Guias OWASP:**
  - RFC 9700 — Best Current Practice for OAuth 2.0 Security: https://datatracker.ietf.org/doc/html/rfc9700
  - RFC 6265bis — Cookies (`SameSite=Lax`/`Strict` e prefixos `__Host-`/`__Secure-`): https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis
  - OWASP Cross-Site Request Forgery Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
  - OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
  - OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
