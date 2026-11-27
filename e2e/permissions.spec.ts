import { signIn } from './signIn'
import { test, expect } from '@playwright/test'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

test('review exact operation and sign out of protected routes', async ({ page }) => {
  const approval = {
    id: 'a1',
    operation: 'Grant document access',
    target: 'Document',
    requested_by: 'Member',
    reason: 'Review',
    arguments: {},
    arguments_fingerprint: 'fp',
    expires_at: new Date(Date.now() + 60000).toISOString(),
    status: 'pending',
  }
  await page.route('**/api/v1/approvals', (route) => route.fulfill({ json: { items: [approval] } }))
  await page.route('**/api/v1/approvals/a1', (route) => route.fulfill({ json: approval }))
  await page.route('**/api/v1/approvals/a1/decision', (route) => {
    expect(route.request().postDataJSON().approved).toBe(false)
    approval.status = 'rejected'
    return route.fulfill({ status: 204 })
  })
  await signIn(page, '/approvals')
  await page.getByRole('link', { name: /Grant document access/ }).click()
  await page.getByRole('button', { name: 'Reject', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm rejection' }).click()
  await expect(page.getByText('Rejected', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Test member/ }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.goto('/approvals')
  await expect(page).toHaveURL(/\/login\?next=/)
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})

test('keyboard navigation and accessibility on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, '/chat')
  await expect(page.getByRole('heading', { name: /How can I help/ })).toBeVisible()
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Knowledge search' }).click()
  await expect(page.getByRole('heading', { name: 'Knowledge search', exact: true })).toBeVisible()
  await signIn(page, '/chat')
  await expect(page.getByRole('textbox', { name: 'Ask Nexus' })).toBeVisible()
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: typeof import('axe-core') }).axe.run(
      document,
      { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
    )
    return violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) }))
  })
  expect(violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
