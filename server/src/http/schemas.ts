import { z } from 'zod'
import { isGameCategory } from '../search/rawg-provider.js'
import { isGenreId } from '../search/tmdb-provider.js'
import { AppError } from '../domain/errors.js'

const currentYearPlus = new Date().getFullYear() + 5

export const kindSchema = z.enum(['movie', 'series', 'game'])
const titleKindSchema = z.enum(['movie', 'series'])
export const idSchema = z.uuid()

const httpsUrlOrEmpty = z
  .string()
  .max(2048)
  .refine((value) => {
    if (value === '') return true
    try {
      return new URL(value).protocol === 'https:'
    } catch {
      return false
    }
  }, 'Must be empty or an https URL')

export const workDetailsSchema = z.strictObject({
  kind: kindSchema,
  title: z.string().trim().min(1).max(200),
  year: z.number().int().min(1800).max(currentYearPlus).nullable(),
  genres: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  synopsis: z.string().trim().max(2000).default(''),
  coverUrl: httpsUrlOrEmpty.default(''),
})

export const importWorkSchema = workDetailsSchema.extend({
  source: z.enum(['tmdb', 'rawg']),
  externalId: z.string().trim().min(1).max(64),
})

export const reviewSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().max(800).default(''),
})

export const watchEntrySchema = z.strictObject({
  status: z.enum(['want', 'done']),
})

const handleSchema = z
  .string()
  .trim()
  .min(3)
  .max(30)
  .regex(/^[a-zA-Z0-9_.-]+$/, 'Use letters, numbers, dot, dash or underscore')

export const registerSchema = z.strictObject({
  inviteCode: z.string().min(1).max(200),
  name: z.string().trim().min(1).max(60),
  handle: handleSchema,
  password: z.string().min(10).max(200),
})

export const loginSchema = z.strictObject({
  handle: z.string().trim().min(1).max(30),
  password: z.string().min(1).max(200),
})

export const searchQuerySchema = z.object({
  kind: kindSchema,
  q: z.string().trim().min(2).max(100),
})

export const browseQuerySchema = z
  .object({
    kind: kindSchema,
    list: z.enum(['trending', 'popular', 'top_rated']).default('trending'),
    page: z.coerce.number().int().min(1).max(500).default(1),
    // A TMDB genre id for films and series, a RAWG category for games. Only known values pass.
    genre: z.string().max(40).optional(),
  })
  .refine(
    ({ kind, genre }) =>
      genre === undefined ||
      (kind === 'game' ? isGameCategory(genre) : /^\d+$/.test(genre) && isGenreId(kind, Number(genre))),
    { path: ['genre'], message: 'Unknown genre for this kind' },
  )

// A TMDB or RAWG id, or a fixture id when no key is configured.
const externalIdSchema = z.string().regex(/^(\d{1,10}|fixture-\d{1,6})$/)

export const titleParamsSchema = z.object({ kind: titleKindSchema, externalId: externalIdSchema })

export const gameParamsSchema = z.object({ externalId: externalIdSchema })

export const workListQuerySchema = z.object({ kind: kindSchema.optional() })

export const reviewListQuerySchema = z.object({
  workId: idSchema.optional(),
  memberId: idSchema.optional(),
})

export const watchlistQuerySchema = z.object({ memberId: idSchema.optional() })

export const workIdParamsSchema = z.object({ workId: idSchema })

/** Parses input or throws a 400 that lists field paths and rules (not the values). */
export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input ?? {})
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }))
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request', details)
  }
  return result.data
}
