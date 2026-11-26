// A clickable list of conversations.
import { Link } from 'react-router-dom'
import { MessageSquare, ChevronRight } from 'lucide-react'
import type { Summary } from '../../../shared/types/workspace'
import { when } from '../../../shared/lib/dates'
import { listPanel, recordClass, recordIcon, recordTitle } from '../../../shared/components/Page'

export function ConversationRows({ items }: { items: Summary[] }) {
  return (
    <div className={listPanel}>
      {items.map((item) => (
        <Link className={recordClass} key={item.id} to={'/chat/' + encodeURIComponent(item.id)}>
          <span className={recordIcon}>
            <MessageSquare size={17} />
          </span>
          <strong className={recordTitle}>{item.title}</strong>
          <time
            className="font-mono text-xs text-[#65705e] max-lg:max-w-[110px] max-sm:hidden"
            dateTime={item.updated}
          >
            {when(item.updated)}
          </time>
          <ChevronRight size={16} />
        </Link>
      ))}
    </div>
  )
}
