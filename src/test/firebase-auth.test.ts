import { afterEach, expect, it, vi } from 'vitest'
import { startLogin, MissingDepartments, type Credentials } from '../shared/auth/auth'

const firebase = vi.hoisted(() => ({
  initializeAuth: vi.fn(),
  inMemoryPersistence: {},
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
}))
vi.mock('@firebase/app', () => ({ initializeApp: vi.fn() }))
vi.mock('@firebase/auth', () => firebase)
const credentials: Credentials = {
  email: 'member@example.org',
  password: 'fixture',
  signup: false,
  departments: [],
}
function account(claims = {}) {
  return {
    user: {
      uid: 'abc',
      email: credentials.email,
      getIdTokenResult: async () => ({
        claims,
        token: 'verified-token',
        expirationTime: new Date().toISOString(),
      }),
    },
  }
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('registers with email and password and saves both departments without granting admin', async () => {
  firebase.createUserWithEmailAndPassword.mockResolvedValue(account())
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response())
  vi.stubGlobal('fetch', fetch)
  const result = await startLogin({
    ...credentials,
    signup: true,
    departments: ['Finance', 'Technology'],
  })
  expect(firebase.createUserWithEmailAndPassword).toHaveBeenCalledWith(
    undefined,
    credentials.email,
    credentials.password,
  )
  expect(JSON.parse(fetch.mock.calls[1][1].body).fields).toEqual({
    departments: {
      arrayValue: { values: [{ stringValue: 'Finance' }, { stringValue: 'Technology' }] },
    },
  })
  expect(result.identity.role).toBe('user')
})
it('reads an existing department profile and the trusted admin claim at login', async () => {
  firebase.signInWithEmailAndPassword.mockResolvedValue(account({ role: 'admin' }))
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        Response.json({
          fields: { departments: { arrayValue: { values: [{ stringValue: 'Technology' }] } } },
        }),
      ),
  )
  expect((await startLogin(credentials)).identity).toMatchObject({
    role: 'admin',
    departments: ['Technology'],
  })
})
it('allows an account with an unfinished profile to complete setup on its next login', async () => {
  firebase.signInWithEmailAndPassword.mockResolvedValue(account())
  const missing = new Response(null, { status: 404 })
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(missing)
      .mockResolvedValueOnce(missing)
      .mockResolvedValueOnce(new Response()),
  )
  await expect(startLogin(credentials)).rejects.toThrow(MissingDepartments)
  expect(
    (await startLogin({ ...credentials, departments: ['Finance'] })).identity.departments,
  ).toEqual(['Finance'])
})
