import { ApiError } from './errors'

export function metric(operation: string, status: number, milliseconds: number) {
  window.dispatchEvent(
    new CustomEvent('nexus:metric', {
      detail: { operation, status, milliseconds: Math.round(milliseconds) },
    }),
  )
}

export function createHttpClient(token: string, expired: () => void) {
  return async function request(
    path: string,
    operation: string,
    init: RequestInit = {},
  ): Promise<unknown> {
    const start = performance.now()
    let status = 0
    const requestId = crypto.randomUUID()
    try {
      const response = await fetch('/api/v1/' + path, {
        ...init,
        cache: 'no-store',
        redirect: 'error',
        credentials: 'omit',
        headers: {
          Authorization: 'Bearer ' + token,
          'X-Request-Id': requestId,
          ...(init.body && !(init.body instanceof FormData)
            ? { 'Content-Type': 'application/json' }
            : {}),
          ...init.headers,
        },
      })
      status = response.status
      if (status === 401) expired()
      if (!response.ok) throw new ApiError(status, requestId)
      return status === 204 ? undefined : await response.json()
    } finally {
      metric(operation, status, performance.now() - start)
    }
  }
}

export type HttpClient = ReturnType<typeof createHttpClient>
