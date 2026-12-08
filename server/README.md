# RickFlix server

Small API for the RickFlix group: keeps the TMDB/RAWG keys off the browser and stores works,
reviews and watchlists so friends can see each other's ratings.

**Stack:** Node 24 + TypeScript, [Fastify](https://fastify.dev) (official plugins for CORS,
cookies, helmet and rate limiting, and async error handling built in), SQLite through the
built-in `node:sqlite` (no native module to compile), zod for input validation, Vitest.

## Run locally

Requires Node 24 or later.

```bash
cd server
npm install
cp .env.example .env          # then set INVITE_CODE (see the comment in the file)
npm run dev                   # http://127.0.0.1:3001
```

| Script                        | What it does                               |
| ----------------------------- | ------------------------------------------ |
| `npm run dev`                 | Starts with reload on change               |
| `npm test`                    | Runs the Vitest suite (in-memory database) |
| `npm run lint`                | oxlint                                     |
| `npm run typecheck`           | TypeScript without emitting                |
| `npm run build` / `npm start` | Compiles to `dist/` and runs it            |

Without `TMDB_API_KEY` / `RAWG_API_KEY`, search returns built-in fictional fixtures, so the
whole flow works before the keys exist.

## Frontend usage

Call the API with `fetch(url, { credentials: 'include' })` and JSON bodies
(`content-type: application/json`). `CORS_ORIGIN` must be the exact frontend origin.

## Authentication

**Choice: invite code to sign up, then a personal handle + password.**

- A shared password alone cannot tell friends apart, but every review needs an author.
  Personal accounts give each review a real owner, and the invite code keeps strangers out.
- Passwords: scrypt from `node:crypto` (salted, memory-hard, N = 2^15). It is on the allowed
  list (bcrypt/argon2/scrypt) and needs no native add-on.
- Sessions: a random 256-bit token in a cookie with `httpOnly`, `SameSite=Strict`,
  `Path=/api` and `Secure` in production or whenever `CORS_ORIGIN` is https. In production,
  an http `CORS_ORIGIN` stops the server at startup. The database stores only the token's SHA-256, so
  a leaked database does not give anyone a live session. Logout deletes the session.
- CSRF: `SameSite=Strict`, plus the API accepts only `application/json` bodies (a cross-site
  form cannot send them without a CORS preflight, and CORS allows only `CORS_ORIGIN`).
- Brute force: sign-up and login are limited to 10 attempts per IP per 15 minutes. Behind a
  proxy, set `TRUST_PROXY` to the hop count or proxy IPs (never `true`, which lets clients
  spoof `X-Forwarded-For`) and keep `HOST=127.0.0.1`.
  Wrong password and unknown handle return the same error, with the same timing.

`SameSite=Strict` means the frontend and the API must be on the same site (for example
`app.example.com` and `api.example.com`, or the API behind the frontend's domain under `/api`).

## API

All routes are under `/api`. Everything except `health`, `auth/register`, `auth/login` and
`auth/logout` needs a session. Errors come back as `{ "error": { "code", "message", "details?" } }`.

| Method  | Path                                           | Body / query                                                               | Notes                                                                                     |
| ------- | ---------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| GET     | `/health`                                      |                                                                            | Liveness                                                                                  |
| POST    | `/auth/register`                               | `{ inviteCode, name, handle, password }`                                   | 201, sets the cookie. Password ≥ 10 chars                                                 |
| POST    | `/auth/login`                                  | `{ handle, password }`                                                     | Sets the cookie                                                                           |
| POST    | `/auth/logout`                                 |                                                                            | 204                                                                                       |
| GET     | `/auth/me`                                     |                                                                            | Current member                                                                            |
| GET     | `/members`                                     |                                                                            | Group members                                                                             |
| GET     | `/search`                                      | `?kind=movie\|series\|game&q=`                                             | Normalized `{ source, externalId, kind, title, year, genres, synopsis, coverUrl }`        |
| GET     | `/browse`                                      | `?kind=movie\|series\|game&list=trending\|popular\|top_rated&page=&genre=` | TMDB or RAWG lists, cached 10 min. `genre`: known TMDB id or RAWG category                |
| GET     | `/tmdb/:kind/:externalId`                      |                                                                            | `{ title, work, reviews, watchStatus }`; `work` is `null` until someone rates or lists it |
| PUT     | `/tmdb/:kind/:externalId/review`               | `{ rating, text? }`                                                        | Creates the work from TMDB data if needed, then saves the review                          |
| PUT     | `/tmdb/:kind/:externalId/watchlist`            | `{ status }`                                                               | Same, for the watchlist                                                                   |
| GET/PUT | `/rawg/:externalId`, `…/review`, `…/watchlist` | as above                                                                   | Same for RAWG games; the title carries `platforms`                                        |
| GET     | `/works`                                       | `?kind=`                                                                   |                                                                                           |
| GET     | `/works/:workId`                               |                                                                            |                                                                                           |
| POST    | `/works`                                       | `{ kind, title, year, genres?, synopsis?, coverUrl? }`                     | Manual entry                                                                              |
| POST    | `/works/import`                                | a search result                                                            | 201 when new, 200 with the existing work for the same `source` + `kind` + `externalId`    |
| GET     | `/reviews`                                     | `?workId=&memberId=`                                                       | Everyone's reviews                                                                        |
| PUT     | `/works/:workId/review`                        | `{ rating: 1-5, text?: ≤ 800 chars }`                                      | Upsert of the caller's own review                                                         |
| DELETE  | `/works/:workId/review`                        |                                                                            | Own review only                                                                           |
| GET     | `/watchlist`                                   | `?memberId=`                                                               | Defaults to the caller                                                                    |
| PUT     | `/watchlist/:workId`                           | `{ status: "want" \| "done" }`                                             | Upsert, caller only                                                                       |
| DELETE  | `/watchlist/:workId`                           |                                                                            | Caller only                                                                               |

The acting member always comes from the session; bodies with a `memberId` are rejected.

Differences from the frontend types: `Work.year` may be `null` (providers do not always know
it), and `Work` has `source` / `externalId` (both `null` for manual entries).

## Security notes

- Secrets only in environment variables; `.env` is git-ignored and only `.env.example` is
  committed. Configuration errors name the variable, never its value.
- Provider failures return a generic 502; upstream URLs (which contain the key) are never
  logged or returned. Cookies are redacted from logs.
- Every query is a prepared statement with bound parameters.
- Helmet headers (`default-src 'none'`, nosniff, frame-ancestors none), a 16 KB body limit,
  a global rate limit (120 requests per minute) 30 searches per minute and 60 browse requests per minute.
- Cover URLs must be `https:` (or empty), so `javascript:` or `data:` URLs cannot reach the UI.
- Text fields are stored as typed. The frontend must render them as text (React's default;
  never `dangerouslySetInnerHTML`) and use `coverUrl` only in `<img src>`.
- By design, any signed-in member can read the member list, all reviews and any member's
  watchlist; writes are limited to the member's own data.
