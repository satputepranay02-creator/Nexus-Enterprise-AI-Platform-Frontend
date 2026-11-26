// Backend calls to list, open, upload and delete documents.
import { z } from 'zod'
import type { HttpClient } from '../../../shared/api/client'
import type { DocumentItem } from '../../../shared/types/workspace'

// Proposed contracts (plan §7): list, detail, multipart upload, delete and ingestion job status.
const status = z.enum(['queued', 'processing', 'completed', 'failed'])
const labels = {
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Ready',
  failed: 'Failed',
} as const
const document = z.object({
  id: z.string(),
  title: z.string(),
  mime_type: z.string(),
  created_at: z.string(),
  uploaded_by: z.string().nullish(),
  status,
  job_id: z.string().nullish(),
})
const kinds: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'text/plain': 'TXT',
}
const encode = encodeURIComponent

function toItem(raw: z.infer<typeof document>): DocumentItem {
  return {
    id: raw.id,
    title: raw.title,
    kind: kinds[raw.mime_type] || raw.mime_type,
    uploaded: raw.created_at,
    uploader: raw.uploaded_by || undefined,
    status: labels[raw.status],
    job: raw.job_id || undefined,
  }
}

export async function listDocuments(request: HttpClient, signal?: AbortSignal) {
  return z
    .object({ items: z.array(document) })
    .parse(await request('documents', 'document.list', { signal }))
    .items.map(toItem)
}

export async function getDocument(request: HttpClient, id: string, signal?: AbortSignal) {
  const item = toItem(
    document.parse(await request('documents/' + encode(id), 'document.read', { signal })),
  )
  if (!item.job || (item.status !== 'Queued' && item.status !== 'Processing')) return item
  const job = z
    .object({ status })
    .parse(await request('ingestion/jobs/' + encode(item.job), 'ingestion.read', { signal }))
  return { ...item, status: labels[job.status] }
}

export async function uploadDocument(request: HttpClient, file: File) {
  const body = new FormData()
  body.append('file', file)
  return toItem(
    document.parse(await request('documents', 'document.upload', { method: 'POST', body })),
  )
}

export async function deleteDocument(request: HttpClient, id: string) {
  await request('documents/' + encode(id), 'document.delete', { method: 'DELETE' })
}
