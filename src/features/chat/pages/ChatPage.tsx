// The chat page: a welcome screen for a new chat, or the messages of an existing one.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { overline, Page } from '../../../shared/components/Page'
import { Dialog, DialogActions } from '../../../shared/components/Dialog'
import { ErrorMessage, ErrorState } from '../../../shared/components/ErrorState'
import { LoadingState } from '../../../shared/components/LoadingState'
import { Button } from '../../../shared/components/Button'
import { useConversations } from '../../conversations'
import { useSendMessage } from '../hooks/useSendMessage'
import { KnowledgeForm } from '../components/KnowledgeForm'
import { MessageList } from '../components/MessageList'
import { Bubble } from '../components/MessageBubble'
import { ChatComposer } from '../components/ChatComposer'

const hero =
  'relative isolate flex min-h-[242px] items-center overflow-hidden rounded-[17px] bg-[radial-gradient(ellipse_at_77%_61%,#304d37_0,#22392b_35%,#18271f_76%)] text-white max-md:min-h-[220px] max-sm:min-h-[222px] max-sm:rounded-xl'

const heroGrid =
  'absolute inset-0 -z-10 bg-[linear-gradient(#a2c79515_1px,transparent_1px),linear-gradient(90deg,#a2c79515_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(90deg,transparent_22%,#000_85%)] max-sm:[background-size:22px_22px]'

const heroTitle =
  'mt-4 mb-3 text-[clamp(2.5rem,3.5vw,3.7rem)] leading-[1.04] font-[530] tracking-[-0.055em] max-md:text-[2.65rem] max-sm:text-[2.35rem]'

const sectionHead = 'mb-[13px] flex items-center justify-between gap-3'

export function ChatPage() {
  const { conversationId = '' } = useParams()
  return <ChatView key={conversationId || 'new'} id={conversationId} />
}

function ChatView({ id }: { id: string }) {
  const { api, identity } = useWorkspace()
  const state = useSendMessage()
  const history = useConversations()
  const cache = useQueryClient()
  const navigate = useNavigate()
  const [showDelete, setDelete] = useState(false)
  const draft = state.drafts[id] || ''
  const failure = state.failures[id]
  const pending = state.active === id
  const input = useRef<HTMLTextAreaElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const conversation = useQuery({
    queryKey: ['messages', identity.scope, id],
    queryFn: ({ signal }) => api.conversation(id, signal),
    enabled: Boolean(id),
  })
  useEffect(() => {
    if (id && conversation.data) {
      bottom.current?.scrollIntoView({ block: 'nearest' })
      void cache.invalidateQueries({ queryKey: ['conversations', identity.scope] })
    }
  }, [id, conversation.data, cache, identity.scope])
  const deletion = useMutation({
    mutationFn: () => api.removeConversation!(id),
    onSuccess: () => {
      cache.removeQueries({ queryKey: ['messages', identity.scope, id] })
      void cache.invalidateQueries({ queryKey: ['conversations', identity.scope] })
      navigate('/chat', { replace: true })
    },
  })
  const available = !id || Boolean(conversation.data && !conversation.isError)
  return (
    <Page chat>
      {!id ? (
        <section className={hero}>
          <div className={heroGrid} />
          <div className="z-[1] w-[66%] px-[clamp(22px,3.1vw,48px)] py-[30px] max-sm:w-[72%] max-sm:px-[17px] max-sm:py-[22px]">
            <div
              className={
                overline + ' flex items-center gap-[9px] text-[#c7ef9c] max-sm:text-[0.65rem]'
              }
            >
              <span className="h-0.5 w-5 bg-[#b7ed76] max-sm:w-3" /> KNOWLEDGE WORKSPACE
            </div>
            <h1 className={heroTitle}>
              How can I help
              <br />
              you today<span className="text-[#cbf799]">?</span>
            </h1>
            <p className="text-[0.98rem] text-[#d5e1d2] max-sm:max-w-[210px] max-sm:text-[0.88rem]">
              Explore your organization's knowledge with Nexus.
            </p>
          </div>
          <KnowledgeForm />
        </section>
      ) : (
        <section>
          <div className={sectionHead}>
            <div>
              <span className={overline + ' text-[#5e7852]'}>CONVERSATION</span>
              <h1 className="mt-[0.4rem] mb-[0.6rem] text-[clamp(1.5rem,2.3vw,2.25rem)] [overflow-wrap:anywhere]">
                {history.data?.find((chat) => chat.id === id)?.title || 'Conversation'}
              </h1>
            </div>
            {api.removeConversation && available && (
              <Button
                variant="icon"
                aria-label="Delete conversation"
                disabled={state.active !== null}
                onClick={() => setDelete(true)}
              >
                <Trash2 size={18} />
              </Button>
            )}
          </div>
          {conversation.isPending ? (
            <LoadingState text="Loading conversation…" />
          ) : conversation.isError ? (
            <ErrorState error={conversation.error} />
          ) : (
            <MessageList id={id} messages={conversation.data.messages} demo={identity.demo} />
          )}
          <div ref={bottom} />
        </section>
      )}
      {pending && (
        <section aria-label="Pending message">
          <Bubble user title={<strong>You</strong>}>
            <p className="whitespace-pre-wrap">{draft.trim()}</p>
          </Bubble>
          <LoadingState text="Preparing an answer…" />
        </section>
      )}
      {available && <ChatComposer id={id} input={input} />}
      {failure && (
        <ErrorMessage>
          {failure.error}
          {failure.uncertain && (
            <Button
              onClick={() => {
                state.edit(id, '')
                state.reset(id)
                input.current?.focus()
              }}
            >
              Dismiss and clear draft
            </Button>
          )}
        </ErrorMessage>
      )}
      {showDelete && (
        <Dialog
          title="Delete conversation?"
          onClose={() => {
            if (!deletion.isPending) setDelete(false)
          }}
        >
          <p>This removes the conversation and its messages from this workspace.</p>
          {deletion.isError && <ErrorState error={deletion.error} />}
          <DialogActions>
            <Button onClick={() => setDelete(false)} disabled={deletion.isPending}>
              Keep conversation
            </Button>
            <Button
              variant="danger"
              disabled={deletion.isPending}
              onClick={() => deletion.mutate()}
            >
              Delete conversation
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Page>
  )
}
