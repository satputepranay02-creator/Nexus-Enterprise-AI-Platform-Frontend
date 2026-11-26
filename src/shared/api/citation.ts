// Checks the shape of a "source" (citation) that the backend sends with an answer.
import { z } from 'zod'

export const citationSchema = z.object({
  document_id: z.string(),
  chunk_id: z.string(),
  title: z.string(),
  snippet: z.string().optional(),
})
