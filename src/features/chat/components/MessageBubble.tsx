// One chat message: who sent it, when, the text, and its sources.
import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { can } from '../../../shared/auth/permissions'
import { when } from '../../../shared/lib/dates'
import type { Message } from '../../../shared/types/workspace'
import { FeedbackButtons } from '../../feedback'
import { CitationList } from './CitationList'

export function Bubble({
  user,
  title,
  time,
  children,
}: {
  user: boolean
  title: ReactNode
  time?: string
  children: ReactNode
}) {
  return (
    <article
      data-author={user ? 'user' : 'assistant'}
      className={'rounded-xl border border-line px-5 py-4 ' + (user ? 'bg-[#edf2e7]' : 'bg-white')}
    >
      <header className="mb-[9px] flex items-center gap-[9px] text-[#32452e]">
        {title}
        {time !== undefined && (
          <time className="ml-auto text-[0.76rem] text-[#626e5e]">{time}</time>
        )}
      </header>
      {children}
    </article>
  )
}

export function MessageBubble({ message, id }: { message: Message; id: string }) {
  const { identity } = useWorkspace()
  const assistant = message.role === 'assistant'
  return (
    <Bubble
      user={!assistant}
      time={when(message.created_at)}
      title={
        <>
          {assistant && <Sparkles size={17} />}
          <strong>
            {assistant ? 'Nexus Assistant' : message.role === 'user' ? 'You' : message.role}
          </strong>
        </>
      }
    >
      <p className="whitespace-pre-wrap">{message.content}</p>
      {!!message.citations?.length && (
        <CitationList citations={message.citations} canOpen={can(identity, 'documents')} />
      )}
      {assistant && identity.demo && <FeedbackButtons id={id} messageId={message.id} />}
    </Bubble>
  )
}
