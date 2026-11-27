// Keeps track of who is signed in and shares login/logout with the whole app.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { endLogin, finishLogin, startLogin } from './auth'
import { SessionContext, isDemo, type Session } from './session'
import type { Identity, Workspace } from '../types/workspace'
import { routeMissing } from '../api/errors'

// `live` and `demo` build the Workspace (the object pages use to load and save data).
// They are passed in from app/providers.tsx so this shared file never imports feature code.
export function AuthProvider({
  children,
  live,
  demo,
}: {
  children: ReactNode
  live: (token: string, expired: () => void) => Workspace
  demo: () => Promise<Workspace>
}) {
  const [session, setSession] = useState<Session | null>(null) // null = signed out
  const [loading, setLoading] = useState(true) // true while sign-in is being checked
  const [error, setError] = useState('') // message shown on the login page
  const cache = useQueryClient()
  const navigate = useNavigate()
  // useCallback keeps the same function between renders, so effects that use it don't re-run.
  const logout = useCallback(() => {
    // Demo mode remembers "signed out" for this tab so a reload doesn't sign back in.
    if (isDemo) sessionStorage.setItem('nexus.demo.signed-out', '1')
    else void endLogin().catch(() => undefined)
    setSession(null)
    cache.clear() // forget all loaded data so the next user can't see it
    setError('')
    navigate('/login', { replace: true })
  }, [cache, navigate])
  const expire = useCallback(() => {
    logout()
    setError('Your session expired. Sign in to continue.')
  }, [logout])
  // Runs once when the app opens: decide whether the user is already signed in.
  useEffect(() => {
    // Set to false if this component goes away, so we don't update state after that.
    let isMounted = true
    async function init() {
      try {
        // Demo mode: sign in automatically unless the user signed out earlier.
        if (isDemo && !sessionStorage.getItem('nexus.demo.signed-out')) {
          const api = await demo()
          if (isMounted)
            setSession({
              identity: {
                scope: 'demo',
                demo: true,
                name: 'Alex Morgan',
                capabilities: ['search', 'documents', 'approvals'],
              },
              api,
            })
        } else if (!isDemo && location.pathname === '/auth/callback') {
          // Real mode: the login provider just sent the user back here. Finish sign-in,
          // build the live Workspace, ask the backend what the user may access, then
          // go to the page they wanted. (On any other URL the user starts signed out.)
          window.history.replaceState(null, '', '/auth/callback')
          const result = await finishLogin()
          const api = live(result.token, expire)
          const identity = await withCapabilities(result.identity, api)
          if (isMounted) {
            cache.clear()
            setSession({ identity, api, expires: result.expires })
            navigate(result.returnTo, { replace: true })
          }
        }
      } catch {
        if (isMounted) {
          setError('Sign-in could not be completed. Start a new sign-in attempt.')
          navigate('/login', { replace: true })
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    void init()
    return () => {
      isMounted = false
    }
    // Bootstrap only once. Route transitions must preserve the active session.
  }, [])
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
  // Called by the Sign in button. Demo mode signs in right away; real mode opens the
  // login provider in a popup and finishes sign-in when it closes.
  async function login(path: string) {
    setError('')
    setLoading(true)
    try {
      if (isDemo) {
        sessionStorage.removeItem('nexus.demo.signed-out')
        const api = await demo()
        cache.clear()
        setSession({
          identity: {
            scope: 'demo',
            demo: true,
            name: 'Alex Morgan',
            capabilities: ['search', 'documents', 'approvals'],
          },
          api,
        })
        navigate(path, { replace: true })
      } else {
        const result = await startLogin(path)
        const api = live(result.token, expire)
        const identity = await withCapabilities(result.identity, api)
        cache.clear()
        setSession({ identity, api, expires: result.expires })
        navigate(result.returnTo, { replace: true })
      }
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
    return me
      ? { ...identity, name: me.name || identity.name, capabilities: me.capabilities }
      : identity
  } catch (error) {
    if (routeMissing(error)) return identity
    throw error
  }
}
