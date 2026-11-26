// Backend call to search documents.
import { z } from 'zod'
import type { HttpClient } from '../../../shared/api/client'
import type { SearchCard } from '../../../shared/api/generated/openapi'

const results = z.object({
  results: z.array(
    z.object({
      document_id: z.string(),
      chunk_id: z.string(),
      title: z.string().nullish(),
      snippet: z.string(),
      page: z.number().nullish(),
      score: z.number().nullish(),
    }),
  ),
})

export async function searchDocuments(
  request: HttpClient,
  query: string,
  signal?: AbortSignal,
): Promise<SearchCard[]> {
  return results.parse(
    await request('search?' + new URLSearchParams({ query, limit: '10' }), 'search.read', {
      signal,
    }),
  ).results
}
