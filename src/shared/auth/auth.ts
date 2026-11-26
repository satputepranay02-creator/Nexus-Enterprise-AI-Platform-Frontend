// Firebase sign-in: starts the login redirect, finishes it when the user comes back, and signs out.
import type { Identity } from '../types/workspace'
export const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
}
export const loginConfigured = Boolean(
  config.apiKey && config.authDomain && config.projectId && import.meta.env.VITE_IDENTITY_PROVIDER,
)
export function safeReturn(path: string | null) {
  return path && /^\/(chat|search|documents|approvals|history)(\/[\w.-]+)?$/.test(path)
    ? path
    : '/chat'
}
async function initialize() {
  const [{ initializeApp }, sdk] = await Promise.all([
    import('@firebase/app'),
    import('@firebase/auth'),
  ])
  const auth = sdk.initializeAuth(initializeApp(config), {
    persistence: sdk.inMemoryPersistence,
    popupRedirectResolver: sdk.browserPopupRedirectResolver,
  })
  if (import.meta.env.VITE_IDENTITY_TENANT) auth.tenantId = import.meta.env.VITE_IDENTITY_TENANT
  return { auth, sdk }
}
let initialization: ReturnType<typeof initialize> | undefined
const getAuth = () => (initialization ??= initialize())
const targetKey = 'nexus.signin.destination'
export async function startLogin(returnTo: string) {
  if (!loginConfigured) throw Error('Identity configuration required')
  const { auth, sdk } = await getAuth()
  const providerId = import.meta.env.VITE_IDENTITY_PROVIDER
  const provider =
    providerId === 'google.com'
      ? new sdk.GoogleAuthProvider()
      : providerId.startsWith('saml.')
        ? new sdk.SAMLAuthProvider(providerId)
        : new sdk.OAuthProvider(providerId)
  sessionStorage.setItem(targetKey, safeReturn(returnTo))
  window.history.replaceState(null, '', '/auth/callback')
  try {
    await sdk.signInWithRedirect(auth, provider)
  } catch (error) {
    window.history.replaceState(null, '', '/login')
    throw error
  }
}
export async function finishLogin() {
  const { auth, sdk } = await getAuth()
  const result = await sdk.getRedirectResult(auth)
  const user = result?.user || auth.currentUser
  if (!user) throw Error('Sign-in was not completed')
  const token = await user.getIdTokenResult()
  const tenant = token.claims.tenant_id || user.tenantId
  if (typeof tenant !== 'string' || !tenant) {
    await sdk.signOut(auth)
    throw Error('Workspace identity is missing')
  }
  const identity: Identity = {
    scope: JSON.stringify([config.projectId, tenant, user.uid]),
    name: user.displayName || 'Workspace member',
    demo: false,
    capabilities: import.meta.env.VITE_ENABLE_SEARCH === 'true' ? ['search'] : [],
  }
  const returnTo = safeReturn(sessionStorage.getItem(targetKey))
  sessionStorage.removeItem(targetKey)
  return { identity, token: token.token, expires: Date.parse(token.expirationTime), returnTo }
}
export async function endLogin() {
  sessionStorage.removeItem(targetKey)
  if (initialization) {
    const { auth, sdk } = await initialization
    await sdk.signOut(auth)
  }
}
