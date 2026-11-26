// Turns failed HTTP responses into friendly error messages.
export class ApiError extends Error {
  constructor(
    public status: number,
    public requestId?: string,
  ) {
    super(
      (
        {
          401: 'Your session has expired. Sign in again.',
          403: 'This item is unavailable to you.',
          404: 'This item is unavailable to you.',
          409: 'The item has changed. Review its current status.',
          413: 'This file exceeds the size limit.',
          422: 'Check your input and try again.',
          429: 'Too many requests. Please wait a moment.',
          501: 'This service is unavailable in this deployment.',
        } as Record<number, string>
      )[status] || 'The request could not be completed. Check your connection and try again.',
    )
  }
}
export function problem(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Please try again.'
}
// True when the backend does not expose a proposed route yet.
export function routeMissing(error: unknown) {
  return error instanceof ApiError && [404, 405, 501].includes(error.status)
}
