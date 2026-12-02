import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { AppError } from '../domain/errors.js'
import type { Member } from '../domain/types.js'
import type { MemberRepository, SessionRepository } from '../repositories/interfaces.js'
import type { PasswordHasher } from './password-hasher.js'

export interface Session {
  token: string
  member: Member
  expiresAt: Date
}

export interface AuthServiceOptions {
  inviteCode: string
  sessionTtlMs: number
  clock?: () => Date
}

const invalidCredentials = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'Invalid handle or password')

const sha256 = (value: string) => createHash('sha256').update(value).digest()

/** Compares secrets in constant time, also when lengths differ. */
function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b))
}

/**
 * Invite-only accounts: the group shares one invite code to sign up, then each
 * friend has an own handle + password. Sessions are random tokens; only their
 * SHA-256 is stored, so a leaked database does not leak live sessions.
 */
export class AuthService {
  private readonly clock: () => Date
  private dummyHash?: Promise<string>

  constructor(
    private readonly members: MemberRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly options: AuthServiceOptions,
  ) {
    this.clock = options.clock ?? (() => new Date())
  }

  async register(input: { inviteCode: string; name: string; handle: string; password: string }): Promise<Session> {
    if (!safeEqual(input.inviteCode, this.options.inviteCode)) {
      throw new AppError(403, 'INVALID_INVITE', 'Invalid invite code')
    }
    if (this.members.findByHandle(input.handle)) {
      throw new AppError(409, 'HANDLE_TAKEN', 'This handle is already in use')
    }
    const passwordHash = await this.hasher.hash(input.password)
    const member = this.members.create({ name: input.name, handle: input.handle, passwordHash })
    return this.startSession(member)
  }

  async login(input: { handle: string; password: string }): Promise<Session> {
    const found = this.members.findByHandle(input.handle)
    if (!found) {
      // Spend the same time as a real check so handles cannot be enumerated by timing.
      await this.hasher.verify(input.password, await this.getDummyHash())
      throw invalidCredentials()
    }
    if (!(await this.hasher.verify(input.password, found.passwordHash))) {
      throw invalidCredentials()
    }
    const { passwordHash: _omit, ...member } = found
    return this.startSession(member)
  }

  authenticate(token: string | undefined): Member | undefined {
    if (!token) return undefined
    const memberId = this.sessions.findActiveMemberId(this.hashToken(token), this.clock())
    return memberId ? this.members.findById(memberId) : undefined
  }

  logout(token: string | undefined): void {
    if (token) this.sessions.delete(this.hashToken(token))
  }

  private startSession(member: Member): Session {
    const now = this.clock()
    this.sessions.deleteExpired(now)
    const token = randomBytes(32).toString('base64url')
    const expiresAt = new Date(now.getTime() + this.options.sessionTtlMs)
    this.sessions.create(this.hashToken(token), member.id, expiresAt)
    return { token, member, expiresAt }
  }

  private hashToken(token: string): string {
    return sha256(token).toString('hex')
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hasher.hash(randomBytes(16).toString('hex'))
    return this.dummyHash
  }
}
