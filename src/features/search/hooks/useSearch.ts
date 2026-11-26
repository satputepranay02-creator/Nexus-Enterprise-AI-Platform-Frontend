// Runs a document search and caches the results.
import { useQuery } from '@tanstack/react-query'
import { useWorkspace } from '../../../shared/auth/session'

export function useSearch(query: string) {
  const { api, identity } = useWorkspace()
  return useQuery({
    queryKey: ['search', identity.scope, query],
    queryFn: ({ signal }) => api.search(query, signal),
    enabled: !!query,
  })
}
