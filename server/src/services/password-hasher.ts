import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

export interface PasswordHasher {
  hash(password: string): Promise<string>
  verify(password: string, storedHash: string): Promise<boolean>
}

const KEY_LENGTH = 64
const SALT_LENGTH = 16

function derive(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    )
  })
}

/**
 * scrypt from node:crypto: memory-hard, salted, no native add-on to compile.
 * Stored format: scrypt$N$r$p$salt$hash (base64url), so parameters can be raised later.
 */
export class ScryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost = { N: 2 ** 15, r: 8, p: 1 }) {}

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH)
    const key = await derive(password, salt, this.options(this.cost))
    const { N, r, p } = this.cost
    return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join('$')
  }

  async verify(password: string, storedHash: string): Promise<boolean> {
    const [scheme, n, r, p, salt, key] = storedHash.split('$')
    if (scheme !== 'scrypt' || !n || !r || !p || !salt || !key) return false
    const expected = Buffer.from(key, 'base64url')
    const actual = await derive(
      password,
      Buffer.from(salt, 'base64url'),
      this.options({ N: Number(n), r: Number(r), p: Number(p) }),
    )
    return actual.length === expected.length && timingSafeEqual(actual, expected)
  }

  private options(cost: { N: number; r: number; p: number }): ScryptOptions {
    return { ...cost, maxmem: 256 * cost.N * cost.r }
  }
}
