// The "Recent chats" list in the sidebar.
import { Link } from 'react-router-dom'
import { History, MessageSquare } from 'lucide-react'
import { useConversations } from '../hooks/useConversations'
import { overline } from '../../../shared/components/Page'

export function ConversationSidebar({ onNavigate }: { onNavigate: () => void }) {
  const recents = useConversations()
  return (
    <div className="mt-6 border-t border-[#374139] px-[7px] pt-5">
      <div className="mx-1 mb-2 flex items-center justify-between">
        <span className={overline + ' text-[#a2b09f]'}>RECENT CHATS</span>
        <Link
          className="flex p-[3px] text-[#b9c6b7]"
          to="/history"
          aria-label="View conversation history"
          onClick={onNavigate}
        >
          <History size={14} />
        </Link>
      </div>
      {recents.data?.slice(0, 4).map((conversation) => (
        <Link
          className="flex items-center gap-[9px] rounded-[5px] px-1 py-2 text-[0.82rem] text-[#b9c6b7] hover:bg-[#2b382c]"
          to={'/chat/' + encodeURIComponent(conversation.id)}
          key={conversation.id}
          onClick={onNavigate}
        >
          <MessageSquare size={14} />
          <span className="truncate">{conversation.title}</span>
        </Link>
      ))}
      {!recents.data?.length && (
        <small className="text-[#b9c6b7]">Chats appear here as you work.</small>
      )}
    </div>
  )
}
