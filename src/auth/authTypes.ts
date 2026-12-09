/** A signed-in group member, as returned by the server. */
export interface AuthMember {
  id: string
  name: string
  handle: string
}

export interface RegisterInput {
  inviteCode: string
  name: string
  handle: string
  password: string
}

export interface LoginInput {
  handle: string
  password: string
}
