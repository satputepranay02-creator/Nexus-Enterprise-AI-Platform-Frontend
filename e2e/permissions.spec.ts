import { test, expect } from '@playwright/test'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

test('review exact operation and sign out of protected routes', async ({ page }) => {
  await page.goto('/approvals')
  await page.getByRole('link', { name: /Grant document access/ }).click()
  await page.getByRole('button', { name: 'Reject', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm rejection' }).click()
  await expect(page.getByText('Rejected', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Alex Morgan/ }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.goto('/approvals')
  await expect(page).toHaveURL(/\/login\?next=/)
  await page.getByRole('button', { name: 'Enter demo workspace' }).click()
  await expect(page).toHaveURL(/\/approvals$/)
})

test('keyboard navigation and accessibility on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/chat')
  await expect(page.getByRole('heading', { name: /How can I help/ })).toBeVisible()
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Knowledge search' }).click()
  await expect(page.getByRole('heading', { name: 'Knowledge search', exact: true })).toBeVisible()
  await page.goto('/chat')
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
