// The page listing all past conversations.
import { useConversations } from '../hooks/useConversations'
import { ConversationRows } from '../components/ConversationRows'
import { Page, PageTitle } from '../../../shared/components/Page'
import { LoadingState } from '../../../shared/components/LoadingState'
import { ErrorState } from '../../../shared/components/ErrorState'
import { EmptyText } from '../../../shared/components/EmptyState'

export function HistoryPage() {
  const history = useConversations()
  return (
    <Page>
      <PageTitle
        kicker="ASSISTANT"
        title="Conversation history"
        description="Reopen a conversation from your workspace."
      />
      {history.isPending ? (
        <LoadingState />
      ) : history.isError ? (
        <ErrorState error={history.error} />
      ) : history.data.length ? (
        <ConversationRows items={history.data} />
      ) : (
        <EmptyText>Your conversations will appear here as you chat.</EmptyText>
      )}
    </Page>
  )
}
