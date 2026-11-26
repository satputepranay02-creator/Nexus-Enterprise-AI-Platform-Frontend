// Holds chat state shared by every chat page and sends messages to the backend.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useWorkspace } from '../../shared/auth/session'
import type { Conversation } from '../../shared/types/workspace'
import { ApiError, problem } from '../../shared/api/errors'
import type { Failure } from './types'
import { ChatContext } from './hooks/useSendMessage'

// Holds chat state shared by every chat page: unsent drafts, failed sends,
// and the one message currently being sent. Only one send can run at a time.
// Each conversation is keyed by its id; a new chat (no id yet) uses ''.
export function ChatProvider({ children }: { children: ReactNode }) {
  const { api, identity } = useWorkspace()
  const cache = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()

  // A ref (not state) so the async send() below can read the latest URL after it awaits.
  const currentPath = useRef(location.pathname)
  currentPath.current = location.pathname

  // Lets us cancel the request in flight. null means nothing is being sent.
  const requestController = useRef<AbortController | null>(null)

  const [active, setActive] = useState<string | null>(null) // id of the chat being sent
  const [drafts, setDrafts] = useState<Record<string, string>>({}) // chat id -> typed text
  const [failures, setFailures] = useState<Record<string, Failure>>({}) // chat id -> last error

  // When this component goes away (e.g. logout), cancel any request still running.
  useEffect(
    () => () => {
      const inFlight = requestController.current
      requestController.current = null
      inFlight?.abort()
    },
    [],
  )

  function edit(id: string, text: string) {
    setDrafts((prev) => ({ ...prev, [id]: text }))
  }

  // Clears the error shown for one chat.
  function reset(id: string) {
    setFailures((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  async function send(id: string, rawText: string) {
    const text = rawText.trim()
    const previousFailure = failures[id]
    // Skip empty or too-long messages, a send already running, or a chat whose
    // last send may or may not have reached the server (user must check first).
    if (!text || text.length > 32000 || requestController.current || previousFailure?.uncertain)
      return

    const thisRequest = new AbortController()
    requestController.current = thisRequest
    setActive(id)
    // Retrying the same text reuses the old key, so the server can tell
    // it's a retry and won't save the message twice.
    const retryKey =
      previousFailure?.text === text ? previousFailure.key : crypto.randomUUID()
    reset(id)
    const pathAtStart = currentPath.current

    try {
      const result = await api.send(id || undefined, text, retryKey, thisRequest.signal)
      // If the request was cancelled or replaced while we waited, ignore the result.
      if (requestController.current !== thisRequest) return

      // Add both messages to the cached conversation right away so the page
      // updates without waiting for a reload from the server.
      const historyKey = ['messages', identity.scope, result.conversation_id]
      const previous = cache.getQueryData<Conversation>(historyKey)
      const timestamp = new Date().toISOString()
      cache.setQueryData<Conversation>(historyKey, {
        id: result.conversation_id,
        messages: [
          ...(previous?.messages || []),
          { role: 'user', content: text, created_at: timestamp },
          {
            role: 'assistant',
            content: result.answer,
            citations: result.citations,
            created_at: timestamp,
          },
        ],
      })
      edit(id, '')
      // Mark the sidebar list and this conversation as stale so they refetch.
      void cache.invalidateQueries({ queryKey: ['conversations', identity.scope] })
      void cache.invalidateQueries({ queryKey: historyKey })
      // A new chat just got its id: move to its URL, unless the user already left the page.
      if (pathAtStart === currentPath.current && !id)
        navigate('/chat/' + encodeURIComponent(result.conversation_id), { replace: true })
    } catch (error) {
      if (requestController.current !== thisRequest) return
      // On a real server, a cancel, network error or 5xx means we can't know
      // whether the message was saved.
      const deliveryUnknown =
        !identity.demo &&
        (thisRequest.signal.aborted || !(error instanceof ApiError) || error.status >= 500)
      const message = deliveryUnknown
        ? 'Delivery is unconfirmed. Check the conversation before starting another turn.'
        : thisRequest.signal.aborted
          ? 'Request cancelled. Your draft is ready.'
          : problem(error)
      setFailures((prev) => ({
        ...prev,
        [id]: { text, key: retryKey, error: message, uncertain: deliveryUnknown },
      }))
      if (id) void cache.invalidateQueries({ queryKey: ['messages', identity.scope, id] })
    } finally {
      if (requestController.current === thisRequest) {
        requestController.current = null
        setActive(null)
      }
    }
  }

  return (
    <ChatContext.Provider
      value={{
        active,
        drafts,
        edit,
        failures,
        send,
        cancel: () => requestController.current?.abort(),
        reset,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}
