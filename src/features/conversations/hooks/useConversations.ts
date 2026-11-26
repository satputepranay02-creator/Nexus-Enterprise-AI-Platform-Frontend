// Fetches the list of recent conversations.
import { useQuery } from '@tanstack/react-query'
import { useWorkspace } from '../../../shared/auth/session'

export function useConversations() {
  const { api, identity } = useWorkspace()
  // useQuery = "fetch this and remember it" (React Query; see app/providers.tsx).
  return useQuery({
    // The cache name for this data. identity.scope keeps each user's data separate.
    queryKey: ['conversations', identity.scope],
    // How to fetch it. `signal` cancels the request if no component needs it anymore.
    queryFn: ({ signal }) => api.recent(signal),
  })
}
