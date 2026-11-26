// Wraps the app in everything it needs: an error screen, the React Query cache, the router, and sign-in.
import { Component, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { metric } from '../shared/api/client'
import { Button } from '../shared/components/Button'
import { liveWorkspace } from './liveWorkspace'

// React Query fetches data from the backend and remembers (caches) it, so pages load fast
// and several components can share one result without fetching it twice.
// Key words used across the app:
// - useQuery({ queryKey, queryFn }): load data. queryKey names the data, e.g.
//   ['documents', userScope]; queryFn is the function that fetches it.
//   It gives back { data, isPending, isError, error }, which pages use to show
//   a spinner, an error, or the result.
// - useMutation({ mutationFn }): change data (send, upload, delete). Call .mutate() to run it.
// - invalidateQueries({ queryKey }): "this data is out of date, fetch it again".
// - setQueryData / removeQueries: write to or remove from the cache directly.
// Settings below: never retry failures automatically, and treat data as fresh for 30 seconds.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30000, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
})
// Loads the demo code only when demo mode is used, so it isn't in the live app download.
const demoWorkspace = () => import('./demoWorkspace').then((demoModule) => demoModule.createDemo())

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    metric('client.exception', 500, performance.now())
  }
  render() {
    return this.state.failed ? (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-[15px]">
        <h1 className="text-[2em]">Unable to display this workspace</h1>
        <Button onClick={() => location.reload()}>Reload workspace</Button>
      </main>
    ) : (
      this.props.children
    )
  }
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Boundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider live={liveWorkspace} demo={demoWorkspace}>
            {children}
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </Boundary>
  )
}
