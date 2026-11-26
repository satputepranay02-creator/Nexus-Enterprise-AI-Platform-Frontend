// Sends one chat message to the backend and checks the reply's shape.
import { z } from 'zod'
import type { ChatRequest, ChatResponse } from '../../../shared/api/generated/openapi'
import type { HttpClient } from '../../../shared/api/client'
import { citationSchema } from '../../../shared/api/citation'

const chat = z.object({
  conversation_id: z.string().min(1),
  answer: z.string(),
  status: z.string(),
  citations: z.array(citationSchema).optional(),
})

export async function sendMessage(
  request: HttpClient,
  id: string | undefined,
  message: string,
  key: string,
  signal: AbortSignal,
): Promise<ChatResponse> {
  const body: ChatRequest = { conversation_id: id ?? null, message }
  return chat.parse(
    await request('chat', 'chat.send', {
      method: 'POST',
      signal,
      headers: { 'Idempotency-Key': key },
      body: JSON.stringify(body),
    }),
  )
}
