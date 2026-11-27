import { signIn } from './signIn'
import { test, expect } from '@playwright/test'

test('ask, inspect citations, rate a response and delete the conversation', async ({ page }) => {
  const text = 'Summarize our annual leave policy.'
  const citation = { document_id: 'policy', chunk_id: '1', title: 'Policy' }
  const answer = 'Read the policy.'
  const created_at = new Date().toISOString()
  await signIn(page, '/chat')
  await page.route('**/api/v1/chat', (route) =>
    route.fulfill({
      json: { conversation_id: 'c1', answer, citations: [citation], status: 'completed' },
    }),
  )
  await page.route('**/api/v1/conversations/c1', (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 204 })
      : route.fulfill({
          json: {
            id: 'c1',
            messages: [
              { role: 'user', content: text, created_at },
              { role: 'assistant', content: answer, citations: [citation], created_at },
            ],
          },
        }),
  )
  await page.route('**/api/v1/feedback', (route) => route.fulfill({ status: 204 }))
  await page.getByRole('textbox', { name: 'Ask Nexus' }).fill(text)
  await page.getByRole('textbox', { name: 'Ask Nexus' }).press('Enter')
  await expect(page).toHaveURL(/\/chat\/[\w-]+$/)
  await expect(page.getByText('Sources', { exact: true })).toBeVisible()
  await page.locator('summary').click()
  await expect(page.getByRole('link', { name: 'Document details' })).toBeVisible()
  await page.getByRole('button', { name: 'Helpful conversation', exact: true }).click()
  await page.getByLabel('Comment (optional)').fill('Clear explanation')
  await page.getByRole('button', { name: 'Save feedback' }).click()
  await expect(page.getByRole('status')).toContainText('Feedback saved')
  await page.getByRole('link', { name: 'View conversation history' }).click()
  await page
    .getByRole('main')
    .getByRole('link', { name: /Summarize our annual leave/ })
    .click()
  await page.getByRole('button', { name: 'Delete conversation' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete conversation' }).click()
  await expect(page).toHaveURL(/\/chat$/)
})

test('keep a cancelled draft until delivery is reviewed', async ({ page }) => {
  await signIn(page, '/chat')
  await page.route('**/api/v1/chat', () => {})
  const composer = page.getByRole('textbox', { name: 'Ask Nexus' })
  await composer.fill('Summarize our annual leave policy.')
  await composer.press('Enter')
  await page.getByRole('button', { name: 'Cancel request' }).press('Enter')
  await expect(page.getByRole('alert')).toContainText('Delivery is unconfirmed')
  await expect(composer).toHaveValue('Summarize our annual leave policy.')
  await expect(page.getByRole('button', { name: 'Send message' })).toBeDisabled()
})
