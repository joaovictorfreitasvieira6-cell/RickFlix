import { describe, expect, it } from 'vitest'
import { SIGNED_IN_MEMBER_ID, withSignedInName } from './memberIdentity'
import { SEED_DATA } from '../data/seed'

describe('withSignedInName', () => {
  it('shows the signed-in name and handle for the sample member "me"', () => {
    const named = withSignedInName(SEED_DATA, { id: 'x', name: 'Ana Real', handle: 'ana.real' })
    const me = named.members.find((member) => member.id === SIGNED_IN_MEMBER_ID)
    expect(me).toMatchObject({ name: 'Ana Real', handle: 'ana.real' })
  })

  it('leaves the other sample friends unchanged', () => {
    const named = withSignedInName(SEED_DATA, { id: 'x', name: 'Ana Real', handle: 'ana.real' })
    expect(named.members.find((member) => member.id === 'ana')).toEqual(
      SEED_DATA.members.find((member) => member.id === 'ana'),
    )
  })

  it('returns the snapshot unchanged when nobody is signed in', () => {
    expect(withSignedInName(SEED_DATA, null)).toBe(SEED_DATA)
  })

  it('does not change the stored sample data', () => {
    const before = JSON.stringify(SEED_DATA)
    withSignedInName(SEED_DATA, { id: 'x', name: 'Outra', handle: 'outra' })
    expect(JSON.stringify(SEED_DATA)).toBe(before)
  })
})
