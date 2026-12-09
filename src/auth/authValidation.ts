export const MIN_PASSWORD_LENGTH = 10
export const MIN_INVITE_LENGTH = 12
export const HANDLE_PATTERN = /^[a-z0-9._-]{3,24}$/

/** Returns the first problem with the sign-up form, in Portuguese, or null when it can be sent. */
export function validateRegistration(input: {
  name: string
  handle: string
  password: string
  inviteCode: string
}): string | null {
  if (!input.name.trim()) return 'Informe seu nome.'
  if (!HANDLE_PATTERN.test(input.handle))
    return 'O usuário deve ter de 3 a 24 letras minúsculas, números, ponto, traço ou underline.'
  if (input.password.length < MIN_PASSWORD_LENGTH)
    return `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
  if (input.inviteCode.trim().length < MIN_INVITE_LENGTH) return 'Informe o código de convite do grupo.'
  return null
}

/** Returns the first problem with the sign-in form, or null. */
export function validateLogin(input: { handle: string; password: string }): string | null {
  if (!input.handle.trim()) return 'Informe seu usuário.'
  if (!input.password) return 'Informe sua senha.'
  return null
}
