import type { FastifyInstance, LightMyRequestResponse } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import { buildApp, type AppDependencies } from '../src/app.js'
import type { AppConfig } from '../src/config.js'
import { openDatabase } from '../src/db/database.js'
import { ScryptPasswordHasher } from '../src/services/password-hasher.js'

export const INVITE_CODE = 'test-invite-code-123'
export const PASSWORD = 'correct horse battery'

export const testConfig = (overrides: Partial<AppConfig> = {}): AppConfig => ({
  isProduction: false,
  host: '127.0.0.1',
  port: 0,
  corsOrigin: 'http://localhost:5173',
  databasePath: ':memory:',
  inviteCode: INVITE_CODE,
  sessionTtlMs: 60 * 60 * 1000,
  trustProxy: false,
  secureCookies: false,
  ...overrides,
})

export interface TestContext {
  app: FastifyInstance
  db: DatabaseSync
}

export async function createTestApp(deps: Partial<AppDependencies> = {}): Promise<TestContext> {
  const db = openDatabase(':memory:')
  const app = await buildApp({
    config: testConfig(),
    db,
    // Low cost keeps tests fast; production uses the default (N = 2^15).
    passwordHasher: new ScryptPasswordHasher({ N: 2 ** 10, r: 8, p: 1 }),
    authAttemptsPerWindow: 1000,
    logger: false,
    ...deps,
  })
  return { app, db }
}

export function sessionCookie(response: LightMyRequestResponse): string {
  const cookie = response.cookies.find((item) => item.name === 'rickflix_session')
  if (!cookie) throw new Error('No session cookie in response')
  return `rickflix_session=${cookie.value}`
}

/** Registers a member and returns its id and cookie header. */
export async function signUp(app: FastifyInstance, handle = 'rick', name = 'Rick') {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { inviteCode: INVITE_CODE, name, handle, password: PASSWORD },
  })
  if (response.statusCode !== 201) throw new Error(`sign up failed: ${response.body}`)
  return { memberId: response.json().member.id as string, cookie: sessionCookie(response) }
}

export const sampleWork = {
  kind: 'movie',
  title: 'Portal Gun Chronicles',
  year: 2019,
  genres: ['Science Fiction'],
  synopsis: 'Dimension hopping.',
  coverUrl: '',
}
