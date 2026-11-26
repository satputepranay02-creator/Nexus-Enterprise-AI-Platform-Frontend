// Backend calls to list, open and delete conversations.
import { z } from 'zod'
import type { HttpClient } from '../../../shared/api/client'
import { ApiError } from '../../../shared/api/errors'
import { citationSchema } from '../../../shared/api/citation'
import type { Conversation, Summary } from '../../../shared/types/workspace'

const message = z.object({
  role: z.string(),
  content: z.string(),
  created_at: z.string(),
  citations: z.array(citationSchema).optional(),
})
const history = z.object({ id: z.string(), messages: z.array(message) })
// Proposed contract: GET /api/v1/conversations (first page).
const list = z.object({
  items: z.array(z.object({ id: z.string(), title: z.string().nullish(), updated_at: z.string() })),
})

export async function getConversation(
  request: HttpClient,
  id: string,
  signal?: AbortSignal,
): Promise<Conversation> {
  const result = history.parse(
    await request('conversations/' + encodeURIComponent(id), 'conversation.read', { signal }),
  )
  if (result.id !== id) throw new ApiError(502)
  return result
}

export async function listConversations(
  request: HttpClient,
  signal?: AbortSignal,
): Promise<Summary[]> {
  return list
    .parse(await request('conversations', 'conversation.list', { signal }))
    .items.map((item) => ({
      id: item.id,
      title: item.title || 'Untitled conversation',
      updated: item.updated_at,
    }))
}

// Proposed contract: DELETE /api/v1/conversations/{id}.
export async function deleteConversation(request: HttpClient, id: string) {
  await request('conversations/' + encodeURIComponent(id), 'conversation.delete', {
    method: 'DELETE',
  })
}
