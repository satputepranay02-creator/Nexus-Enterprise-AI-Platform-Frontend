import { test, expect } from '@playwright/test'

test('upload, ingest, find and delete a text document', async ({ page }) => {
  await page.goto('/documents')
  await page.getByRole('button', { name: 'Upload document' }).click()
  await page.getByLabel('Document file').setInputFiles({
    name: 'meeting.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Workshop planning includes a telescope demonstration.'),
  })
  await page.getByRole('button', { name: 'Upload', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'meeting.txt' })).toBeVisible()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 18000 })
  await page.getByRole('link', { name: 'Knowledge search' }).click()
  await page.getByRole('textbox', { name: 'Search documents' }).fill('telescope')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('link', { name: 'View document' }).click()
  await page.getByRole('button', { name: 'Delete document' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete document' }).click()
  await expect(page).toHaveURL(/\/documents$/)
  await expect(page.getByRole('link', { name: /meeting.txt/ })).toHaveCount(0)
})
