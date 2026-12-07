import { describe, expect, it } from 'vitest'
import { validateLogin, validateRegistration } from './authValidation'

const good = { name: 'Ana', handle: 'ana.lima', password: 'senha-de-teste', inviteCode: 'codigo-de-convite-longo' }

describe('validateRegistration', () => {
  it('accepts a complete form', () => {
    expect(validateRegistration(good)).toBeNull()
  })

  it('checks the handle format', () => {
    expect(validateRegistration({ ...good, handle: 'ab' })).toMatch(/usuário/)
    expect(validateRegistration({ ...good, handle: 'Com Espaço' })).toMatch(/usuário/)
  })

  it('requires a password of at least 10 characters', () => {
    expect(validateRegistration({ ...good, password: 'curta' })).toMatch(/10 caracteres/)
  })

  it('requires the invite code', () => {
    expect(validateRegistration({ ...good, inviteCode: '' })).toMatch(/convite/)
  })
})

describe('validateLogin', () => {
  it('requires both fields', () => {
    expect(validateLogin({ handle: '', password: 'x' })).toMatch(/usuário/)
    expect(validateLogin({ handle: 'ana', password: '' })).toMatch(/senha/)
    expect(validateLogin({ handle: 'ana', password: 'x' })).toBeNull()
  })
})
