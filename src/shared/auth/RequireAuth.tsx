// Wrappers that send signed-out users to /login and hide pages the user has no access to.
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Capability } from '../types/workspace'
import { useAuth, useWorkspace } from './session'
import { safeReturn } from './auth'
import { can } from './permissions'
import { LoadingState } from '../components/LoadingState'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-[15px]">
        <LoadingState text="Opening workspace…" />
      </main>
    )
  if (!session)
    return (
      <Navigate to={'/login?next=' + encodeURIComponent(safeReturn(location.pathname))} replace />
    )
  return children
}

// Hides screens the user cannot use. The backend still enforces access.
export function RequireCapability({
  cap,
  children,
  fallback,
}: {
  cap: Capability
  children: ReactNode
  fallback: ReactNode
}) {
  return can(useWorkspace().identity, cap) ? children : fallback
}
