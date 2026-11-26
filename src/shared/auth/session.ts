// The sign-in context, plus hooks: useAuth() for login state, useWorkspace() for the signed-in user and API.
import { createContext, useContext } from 'react'
import type { Identity, Workspace } from '../types/workspace'

export const isDemo = import.meta.env.VITE_WORKSPACE_MODE === 'demo'
export interface Session {
  identity: Identity
  api: Workspace
  expires?: number
}
interface Auth {
  session: Session | null
  loading: boolean
  error: string
  login: (path: string) => Promise<void>
  logout: () => void
}
export const SessionContext = createContext<Auth | null>(null)
export const useAuth = () => useContext(SessionContext)!
export const useWorkspace = () => useAuth().session!
