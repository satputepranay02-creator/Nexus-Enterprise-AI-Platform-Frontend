import { z } from 'zod'

export const citationSchema = z.object({
  document_id: z.string(),
  chunk_id: z.string(),
  title: z.string(),
  snippet: z.string().optional(),
})
