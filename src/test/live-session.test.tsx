import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { liveWorkspace } from '../app/liveWorkspace'
import { useAuth } from '../shared/auth/session'

vi.mock('../shared/auth/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../shared/auth/auth')>()),
  startLogin: async () => ({
    identity: {
      scope: 'project/user',
      name: 'Fixture user',
      role: 'user',
      departments: ['Finance'],
      capabilities: [],
    },
    token: 'fixture',
    expires: Date.now() + 3600000,
  }),
  endLogin: async () => undefined,
}))
function Probe() {
  const { session, loading, login } = useAuth()
  if (loading) return <p>Loading</p>
  if (!session)
    return (
      <button
        onClick={() =>
          void login('/chat', {
            email: 'user@example.org',
            password: 'fixture',
            signup: false,
            departments: [],
          })
        }
      >
        Signed out
      </button>
    )
  return (
    <button onClick={() => void session.api.conversation('id').catch(() => undefined)}>
      {session.identity.name}
    </button>
  )
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
it('clears scoped server state when a live request returns HTTP 401', async () => {
  history.replaceState(null, '', '/login')
  // GET /me is not deployed yet (404); every other call reports an expired session.
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(new Response(null, { status: url.endsWith('/me') ? 404 : 401 })),
    ),
  )
  const query = new QueryClient()
  render(
    <QueryClientProvider client={query}>
      <BrowserRouter>
        <AuthProvider live={liveWorkspace}>
          <Probe />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByText('Signed out'))
  const button = await screen.findByRole('button', { name: 'Fixture user' })
  act(() => query.setQueryData(['messages', 'project/user', 'id'], { messages: ['private'] }))
  fireEvent.click(button)
  await waitFor(() => expect(screen.getByText('Signed out')).toBeTruthy())
  expect(query.getQueryCache().getAll()).toHaveLength(0)
  expect(location.pathname).toBe('/login')
})
it('starts signed out on a protected URL', async () => {
  history.replaceState(null, '', '/documents')
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BrowserRouter>
        <AuthProvider live={liveWorkspace}>
          <Probe />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Signed out')).toBeTruthy()
})
