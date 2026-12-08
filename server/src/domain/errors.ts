/** Error with an HTTP status and a stable code that is safe to show to clients. */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export const unauthorized = (message = 'Authentication required') =>
  new AppError(401, 'UNAUTHORIZED', message)

export const handleTaken = () => new AppError(409, 'HANDLE_TAKEN', 'This handle is already in use')

export const notFound = (what: string) => new AppError(404, 'NOT_FOUND', `${what} not found`)
