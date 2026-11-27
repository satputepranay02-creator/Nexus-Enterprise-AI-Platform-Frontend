// Keeps track of who is signed in and shares login/logout with the whole app.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { endLogin, MissingDepartments, startLogin, type Credentials } from './auth'
import { SessionContext, type Session } from './session'
import type { Identity, Workspace } from '../types/workspace'
import { routeMissing } from '../api/errors'

export function AuthProvider({
  children,
  live,
}: {
  children: ReactNode
  live: (token: string, expired: () => void) => Workspace
}) {
  const [session, setSession] = useState<Session | null>(null) // null = signed out
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('') // message shown on the login page
  const [needsDepartments, setNeedsDepartments] = useState(false)
  const cache = useQueryClient()
  const navigate = useNavigate()
  // useCallback keeps the same function between renders, so effects that use it don't re-run.
  const logout = useCallback(() => {
    void endLogin().catch(() => undefined)
    setSession(null)
    cache.clear() // forget all loaded data so the next user can't see it
    setError('')
    navigate('/login', { replace: true })
  }, [cache, navigate])
  const expire = useCallback(() => {
    logout()
    setError('Your session expired. Sign in to continue.')
  }, [logout])
  // Sign the user out when their token expires. A timer handles it if the tab is open;
  // the focus check catches it if the computer was asleep and the timer was late.
  useEffect(() => {
    if (!session?.expires) return
    const check = () => {
      if (Date.now() >= session.expires!) expire()
    }
    // 2147483647 ms (~24 days) is the longest delay setTimeout allows.
    const timer = setTimeout(check, Math.min(session.expires - Date.now(), 2147483647))
    window.addEventListener('focus', check)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', check)
    }
  }, [session, expire])
  async function login(path: string, credentials: Credentials) {
    setError('')
    setLoading(true)
    try {
      const result = await startLogin(credentials)
      const api = live(result.token, expire)
      const identity = await withCapabilities(result.identity, api)
      cache.clear()
      setSession({ identity, api, expires: result.expires })
      setNeedsDepartments(false)
      navigate(path, { replace: true })
    } catch (cause) {
      if (cause instanceof MissingDepartments) setNeedsDepartments(true)
      const code = (cause as { code?: string })?.code
      setError(
        cause instanceof MissingDepartments
          ? 'Select your departments to finish signing in.'
          : code === 'auth/email-already-in-use'
            ? 'An account already uses this email. Sign in to continue.'
            : code === 'auth/weak-password' || code === 'auth/password-does-not-meet-requirements'
              ? 'Choose a stronger password.'
              : code === 'auth/invalid-credential'
                ? 'Check your email and password.'
                : 'Could not open your workspace. Try signing in again.',
      )
      await endLogin().catch(() => undefined)
    } finally {
      setLoading(false)
    }
  }
  return (
    <SessionContext.Provider value={{ session, loading, error, needsDepartments, login, logout }}>
      {children}
    </SessionContext.Provider>
  )
}

// Prefer backend-reported capabilities. Until GET /me exists, keep the token-derived defaults.
async function withCapabilities(identity: Identity, api: Workspace): Promise<Identity> {
  try {
    const me = await api.me?.()
    return me
      ? { ...identity, name: me.name || identity.name, capabilities: me.capabilities }
      : identity
  } catch (error) {
    if (routeMissing(error)) return identity
    throw error
  }
}
