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
      {messages.map((m, i) => (
        <MessageBubble key={m.id || m.created_at + i} message={m} id={id} />
      ))}
      {!demo &&
        import.meta.env.VITE_ENABLE_FEEDBACK === 'true' &&
        messages.some((m) => m.role === 'assistant') && <FeedbackButtons id={id} />}
    </div>
  )
}
