// Sends every HTTP request to the backend, adds the sign-in token, and records how long each call took.
import { ApiError } from './errors'

// Broadcasts a "nexus:metric" browser event (e.g. "chat.send took 820 ms, status 200").
// Nothing listens yet; a monitoring tool can hook in later.
export function metric(operation: string, status: number, milliseconds: number) {
  window.dispatchEvent(
    new CustomEvent('nexus:metric', {
      detail: { operation, status, milliseconds: Math.round(milliseconds) },
    }),
  )
}

// Builds a request() function that remembers the user's sign-in token.
// `expired` is called when the server says the token is no longer valid (HTTP 401).
export function createHttpClient(token: string, expired: () => void) {
  // path: e.g. 'documents/123'. operation: a short name used for timing, e.g. 'document.read'.
  return async function request(
    path: string,
    operation: string,
    init: RequestInit = {},
  ): Promise<unknown> {
    const start = performance.now()
    let status = 0
    // A unique id per request, shown in error messages so the backend team can find it in their logs.
    const requestId = crypto.randomUUID()
    try {
      const response = await fetch('/api/v1/' + path, {
        ...init,
        cache: 'no-store', // always ask the server, never use the browser's saved copy
        redirect: 'error',
        credentials: 'omit', // don't send cookies; the token below proves who the user is
        headers: {
          Authorization: 'Bearer ' + token,
          'X-Request-Id': requestId,
          // Mark the body as JSON, except for file uploads (FormData sets its own type).
          ...(init.body && !(init.body instanceof FormData)
            ? { 'Content-Type': 'application/json' }
            : {}),
          ...init.headers,
        },
      })
      status = response.status
      if (status === 401) expired()
      if (!response.ok) throw new ApiError(status, requestId)
      // 204 means "success, no content", so there is no JSON to read.
      return status === 204 ? undefined : await response.json()
    } finally {
      // Runs on success and on failure, so every call gets timed.
      metric(operation, status, performance.now() - start)
    }
  }
}

export type HttpClient = ReturnType<typeof createHttpClient>
