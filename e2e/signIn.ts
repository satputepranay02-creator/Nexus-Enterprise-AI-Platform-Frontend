import { expect, type Page } from '@playwright/test'

export async function signIn(page: Page, path: string) {
  const email = 'member@example.test'
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const token = [
    encode({ alg: 'none' }),
    encode({ sub: 'member', iat: now, exp: now + 3600, auth_time: now }),
    '',
  ].join('.')
  await page.route('https://identitytoolkit.googleapis.com/**', (route) => {
    const account = { localId: 'member', email, emailVerified: true }
    const json = route.request().url().includes('accounts:lookup')
      ? { users: [account] }
      : { ...account, idToken: token, refreshToken: 'fixture', expiresIn: '3600' }
    return route.fulfill({ json })
  })
  await page.route('https://firestore.googleapis.com/**', (route) =>
    route.fulfill({
      json: {
        fields: { departments: { arrayValue: { values: [{ stringValue: 'Technology' }] } } },
      },
    }),
  )
  await page.route('**/api/v1/me', (route) =>
    route.fulfill({
      json: { display_name: 'Test member', capabilities: ['documents', 'search', 'approvals'] },
    }),
  )
  await page.route('**/api/v1/conversations', (route) => route.fulfill({ status: 404 }))
  await page.goto(path)
  await expect(page).toHaveURL(/\/login\?next=/)
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(path + '$'))
}
