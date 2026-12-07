/** Error from the auth API or the network. The message is already in Portuguese and safe to show. */
export class AuthError extends Error {
  readonly code: string
  readonly status: number

  constructor(message: string, code: string, status: number) {
    super(message)
    this.name = 'AuthError'
    this.code = code
    this.status = status
  }
}

export const SERVER_OFF_MESSAGE = 'Não foi possível falar com o servidor. Verifique se ele está ligado e tente de novo.'

/** Friendly texts for the error codes the server can return. Unknown codes fall back to a generic message. */
const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Usuário ou senha incorretos.',
  INVALID_INVITE: 'Código de convite inválido.',
  HANDLE_TAKEN: 'Esse usuário já existe. Escolha outro.',
  UNAUTHENTICATED: 'Entre na sua conta para continuar.',
  RATE_LIMITED: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  VALIDATION_ERROR: 'Confira os dados informados.',
}

export function messageForCode(code: string | undefined, fallback: string): string {
  return (code && MESSAGES[code]) || fallback
}
