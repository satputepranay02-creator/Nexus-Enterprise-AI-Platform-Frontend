// Shows all the messages in a conversation.
import type { Message } from '../../../shared/types/workspace'
import { FeedbackButtons } from '../../feedback'
import { MessageBubble } from './MessageBubble'

export function MessageList({
  id,
  messages,
  demo,
}: {
  id: string
  messages: Message[]
  demo: boolean
}) {
  return (
    <div className="grid gap-4" role="log" aria-label="Conversation messages">
      {messages.map((message, index) => (
        <MessageBubble key={message.id || message.created_at + index} message={message} id={id} />
      ))}
      {!demo &&
        import.meta.env.VITE_ENABLE_FEEDBACK === 'true' &&
        messages.some((message) => message.role === 'assistant') && <FeedbackButtons id={id} />}
    </div>
  )
}
