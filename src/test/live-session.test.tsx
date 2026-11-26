import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { liveWorkspace } from '../app/liveWorkspace'
import { createDemo } from '../app/demoWorkspace'
import { useAuth } from '../shared/auth/session'

vi.hoisted(() => vi.stubEnv('VITE_WORKSPACE_MODE', 'live'))
vi.mock('../shared/auth/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../shared/auth/auth')>()),
  finishLogin: async () => ({
    identity: { scope: 'tenant/user', name: 'Fixture user', capabilities: [], demo: false },
    token: 'fixture',
    expires: Date.now() + 3600000,
    returnTo: '/chat',
  }),
  endLogin: async () => undefined,
}))
function Probe() {
  const { session, loading } = useAuth()
  if (loading) return <p>Loading</p>
  if (!session) return <p>Signed out</p>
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
  history.replaceState(null, '', '/auth/callback')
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
        <AuthProvider live={liveWorkspace} demo={async () => createDemo()}>
          <Probe />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>,
  )
  const button = await screen.findByRole('button', { name: 'Fixture user' })
  act(() => query.setQueryData(['messages', 'tenant/user', 'id'], { messages: ['private'] }))
  fireEvent.click(button)
  await waitFor(() => expect(screen.getByText('Signed out')).toBeTruthy())
  expect(query.getQueryCache().getAll()).toHaveLength(0)
  expect(location.pathname).toBe('/login')
})
it('opens a protected URL with no live identity and no demo fallback', async () => {
  history.replaceState(null, '', '/documents')
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BrowserRouter>
        <AuthProvider live={liveWorkspace} demo={async () => createDemo()}>
          <Probe />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Signed out')).toBeTruthy()
})
