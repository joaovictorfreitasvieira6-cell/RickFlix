import type { AuthMember } from '../auth/authTypes'
import type { CatalogSnapshot, Member } from '../domain/types'

/** Id of the member that stands for the signed-in person in the local catalog. */
export const SIGNED_IN_MEMBER_ID = 'me'

/**
 * Makes the sample member "me" show the real signed-in name and handle. The catalog is still local in this
 * step, so the other sample friends stay as they are.
 */
export function withSignedInName(snapshot: CatalogSnapshot, signedIn: AuthMember | null): CatalogSnapshot {
  if (!signedIn) return snapshot
  const members: Member[] = snapshot.members.map((member) =>
    member.id === SIGNED_IN_MEMBER_ID ? { ...member, name: signedIn.name, handle: signedIn.handle } : member,
  )
  return { ...snapshot, members }
}
