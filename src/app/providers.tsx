import { Component, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { metric } from '../shared/api/client'
import { Button } from '../shared/components/Button'
import { liveWorkspace } from './liveWorkspace'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30000, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
})
const demoWorkspace = () => import('./demoWorkspace').then((m) => m.createDemo())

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
