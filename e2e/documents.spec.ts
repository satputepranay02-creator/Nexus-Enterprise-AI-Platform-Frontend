import { signIn } from './signIn'
import { test, expect } from '@playwright/test'

test('upload, ingest, find and delete a text document', async ({ page }) => {
  const doc = {
    id: 'd1',
    title: 'meeting.txt',
    mime_type: 'text/plain',
    created_at: new Date().toISOString(),
    status: 'processing',
    job_id: 'j1',
  }
  await page.route('**/api/v1/documents', (route) =>
    route.fulfill({ json: route.request().method() === 'POST' ? doc : { items: [] } }),
  )
  await page.route('**/api/v1/documents/d1', (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: doc }),
  )
  await page.route('**/api/v1/ingestion/jobs/j1', (route) =>
    route.fulfill({ json: { status: 'completed' } }),
  )
  await page.route('**/api/v1/search?**', (route) =>
    route.fulfill({
      json: {
        results: [{ document_id: 'd1', chunk_id: '1', title: doc.title, snippet: 'telescope' }],
      },
    }),
  )
  await signIn(page, '/documents')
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
