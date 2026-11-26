import { useQuery } from '@tanstack/react-query'
import { useWorkspace } from '../../../shared/auth/session'

export function useConversations() {
  const { api, identity } = useWorkspace()
  return useQuery({
    queryKey: ['conversations', identity.scope],
    queryFn: ({ signal }) => api.recent(signal),
  })
}
