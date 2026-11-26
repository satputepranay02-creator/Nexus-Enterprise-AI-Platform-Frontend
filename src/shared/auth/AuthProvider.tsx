import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { endLogin, finishLogin, startLogin } from './auth'
import { SessionContext, isDemo, type Session } from './session'
import type { Identity, Workspace } from '../types/workspace'
import { routeMissing } from '../api/errors'

// The app layer supplies the workspaces so shared code never imports features.
export function AuthProvider({
  children,
  live,
  demo,
}: {
  children: ReactNode
  live: (token: string, expired: () => void) => Workspace
  demo: () => Promise<Workspace>
}) {
  const [session, set] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const cache = useQueryClient()
  const navigate = useNavigate()
  const logout = useCallback(() => {
    if (isDemo) sessionStorage.setItem('nexus.demo.signed-out', '1')
    else void endLogin().catch(() => undefined)
    set(null)
    cache.clear()
    setError('')
    navigate('/login', { replace: true })
  }, [cache, navigate])
  const expire = useCallback(() => {
    logout()
    setError('Your session expired. Sign in to continue.')
  }, [logout])
  useEffect(() => {
    let active = true
    async function init() {
      try {
        if (isDemo && !sessionStorage.getItem('nexus.demo.signed-out')) {
          const api = await demo()
          if (active)
            set({
              identity: {
                scope: 'demo',
                demo: true,
                name: 'Alex Morgan',
                capabilities: ['search', 'documents', 'approvals'],
              },
              api,
            })
        } else if (!isDemo && location.pathname === '/auth/callback') {
          window.history.replaceState(null, '', '/auth/callback')
          const result = await finishLogin()
          const api = live(result.token, expire)
          const identity = await withCapabilities(result.identity, api)
          if (active) {
            cache.clear()
            set({ identity, api, expires: result.expires })
            navigate(result.returnTo, { replace: true })
          }
        }
      } catch {
        if (active) {
          setError('Sign-in could not be completed. Start a new sign-in attempt.')
          navigate('/login', { replace: true })
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
    // Bootstrap only once. Route transitions must preserve the active session.
  }, [])
  useEffect(() => {
    if (!session?.expires) return
    const check = () => {
      if (Date.now() >= session.expires!) expire()
    }
    const timer = setTimeout(check, Math.min(session.expires - Date.now(), 2147483647))
    window.addEventListener('focus', check)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', check)
    }
  }, [session, expire])
  async function login(path: string) {
    setError('')
    setLoading(true)
    try {
      if (isDemo) {
        sessionStorage.removeItem('nexus.demo.signed-out')
        const api = await demo()
        cache.clear()
        set({
          identity: {
            scope: 'demo',
            demo: true,
            name: 'Alex Morgan',
            capabilities: ['search', 'documents', 'approvals'],
          },
          api,
        })
        navigate(path, { replace: true })
      } else await startLogin(path)
    } catch {
      setError(
        'Your identity provider could not complete sign-in. Check the deployment configuration and try again.',
      )
    } finally {
      setLoading(false)
    }
  }
  return (
    <SessionContext.Provider value={{ session, loading, error, login, logout }}>
      {children}
    </SessionContext.Provider>
  )
}

// Prefer backend-reported capabilities. Until GET /me exists, keep the token-derived defaults.
async function withCapabilities(identity: Identity, api: Workspace): Promise<Identity> {
  try {
    const me = await api.me?.()
    return me ? { ...identity, name: me.name || identity.name, capabilities: me.capabilities } : identity
  } catch (e) {
    if (routeMissing(e)) return identity
    throw e
  }
}
