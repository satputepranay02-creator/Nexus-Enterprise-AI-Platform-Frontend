import type { Department, Identity } from '../types/workspace'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
}
export const loginConfigured = Boolean(config.apiKey && config.authDomain && config.projectId)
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
  const auth = sdk.initializeAuth(initializeApp(config), { persistence: sdk.inMemoryPersistence })
  return { auth, sdk }
}
let initialization: ReturnType<typeof initialize> | undefined
export interface Credentials {
  email: string
  password: string
  signup: boolean
  departments: Department[]
}
export class MissingDepartments extends Error {}
export async function startLogin(input: Credentials) {
  const { auth, sdk } = await (initialization ??= initialize())
  const authenticate = input.signup
    ? sdk.createUserWithEmailAndPassword
    : sdk.signInWithEmailAndPassword
  const { user } = await authenticate(auth, input.email.trim(), input.password)
  const token = await user.getIdTokenResult()
  const url =
    'https://firestore.googleapis.com/v1/projects/' +
    config.projectId +
    '/databases/(default)/documents/workspaceProfiles/' +
    encodeURIComponent(user.uid)
  const headers = { Authorization: 'Bearer ' + token.token, 'Content-Type': 'application/json' }
  const response = await fetch(url, { headers })
  let departments: Department[]
  if (response.status === 404) {
    if (!input.departments.length) throw new MissingDepartments()
    const saved = await fetch(url + '?currentDocument.exists=false', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        fields: {
          departments: {
            arrayValue: { values: input.departments.map((stringValue) => ({ stringValue })) },
          },
        },
      }),
    })
    if (!saved.ok) throw Error('Profile save failed')
    departments = input.departments
  } else {
    if (!response.ok) throw Error('Profile unavailable')
    const profile = await response.json()
    const values = profile.fields?.departments?.arrayValue?.values
    departments = (['Finance', 'Technology'] as const).filter(
      (d) => Array.isArray(values) && values.some((item) => item?.stringValue === d),
    )
    if (!departments.length) throw Error('Invalid profile')
  }
  const identity: Identity = {
    scope: JSON.stringify([config.projectId, user.uid]),
    name: user.displayName || user.email || 'Workspace member',
    role: token.claims.role === 'admin' ? 'admin' : 'user',
    departments,
    capabilities: import.meta.env.VITE_ENABLE_SEARCH === 'true' ? ['search'] : [],
  }
  return { identity, token: token.token, expires: Date.parse(token.expirationTime) }
}
export async function endLogin() {
  if (initialization) {
    const { auth, sdk } = await initialization
    await sdk.signOut(auth)
  }
}
