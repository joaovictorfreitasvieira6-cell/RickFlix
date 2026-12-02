import { isIP } from 'node:net'
import { z } from 'zod'

/** Treats empty strings from .env files as "not set". */
const optionalSecret = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional(),
)

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  CORS_ORIGIN: z.url().default('http://localhost:5173'),
  DATABASE_PATH: z.string().min(1).default('./data/rickflix.db'),
  INVITE_CODE: z.string().min(12, 'INVITE_CODE must have at least 12 characters'),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().max(24 * 90).default(168),
  TRUST_PROXY: z
    .string()
    .trim()
    .default('false')
    .refine((value) => value !== 'true', 'Use a hop count (e.g. 1) or proxy IPs, never "true"')
    .refine(
      (value) => value === 'false' || /^\d+$/.test(value) || value.split(',').every((ip) => isIP(ip.trim().split('/')[0] ?? '') !== 0),
      'Use false, a hop count (e.g. 1) or a comma-separated list of proxy IPs/CIDRs',
    ),
  TMDB_API_KEY: optionalSecret,
  RAWG_API_KEY: optionalSecret,
})

export interface AppConfig {
  isProduction: boolean
  host: string
  port: number
  corsOrigin: string
  databasePath: string
  inviteCode: string
  sessionTtlMs: number
  /** false, a hop count, or the proxy IPs/CIDRs whose X-Forwarded-For is trusted. Never `true`. */
  trustProxy: false | number | string[]
  /** Session cookie gets Secure: in production, or whenever the frontend is served over https. */
  secureCookies: boolean
  tmdbApiKey?: string
  rawgApiKey?: string
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(env)
  if (!result.success) {
    // Report only variable names and rules, never the values.
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`Invalid configuration:\n- ${problems.join('\n- ')}`)
  }
  const parsed = result.data
  const isProduction = parsed.NODE_ENV === 'production'
  const corsIsHttps = new URL(parsed.CORS_ORIGIN).protocol === 'https:'
  if (isProduction && !corsIsHttps) {
    throw new Error('Invalid configuration:\n- CORS_ORIGIN: must be https in production')
  }
  return {
    isProduction,
    secureCookies: isProduction || corsIsHttps,
    host: parsed.HOST,
    port: parsed.PORT,
    corsOrigin: new URL(parsed.CORS_ORIGIN).origin,
    databasePath: parsed.DATABASE_PATH,
    inviteCode: parsed.INVITE_CODE,
    sessionTtlMs: parsed.SESSION_TTL_HOURS * 60 * 60 * 1000,
    trustProxy: parseTrustProxy(parsed.TRUST_PROXY),
    tmdbApiKey: parsed.TMDB_API_KEY,
    rawgApiKey: parsed.RAWG_API_KEY,
  }
}

function parseTrustProxy(value: string): false | number | string[] {
  if (value === 'false') return false
  if (/^\d+$/.test(value)) return Number(value)
  return value.split(',').map((ip) => ip.trim())
}
