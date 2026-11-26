import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useWorkspace } from '../../shared/auth/session'
import type { Conversation } from '../../shared/types/workspace'
import { ApiError, problem } from '../../shared/api/errors'
import type { Failure } from './types'
import { ChatContext } from './hooks/useSendMessage'

export function ChatProvider({ children }: { children: ReactNode }) {
  const { api, identity } = useWorkspace(),
    cache = useQueryClient(),
    navigate = useNavigate(),
    location = useLocation()
  const path = useRef(location.pathname)
  path.current = location.pathname
  const controller = useRef<AbortController | null>(null)
  const [active, setActive] = useState<string | null>(null),
    [drafts, setDrafts] = useState<Record<string, string>>({}),
    [failures, setFailures] = useState<Record<string, Failure>>({})
  useEffect(
    () => () => {
      const active = controller.current
      controller.current = null
      active?.abort()
    },
    [],
  )
  function edit(id: string, text: string) {
    setDrafts((prev) => ({ ...prev, [id]: text }))
  }
  function reset(id: string) {
    setFailures((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }
  async function send(id: string, raw: string) {
    const text = raw.trim(),
      old = failures[id]
    if (!text || text.length > 32000 || controller.current || old?.uncertain) return
    const ctl = new AbortController()
    controller.current = ctl
    setActive(id)
    const key = old?.text === text ? old.key : crypto.randomUUID()
    reset(id)
    const origin = path.current
    try {
      const result = await api.send(id || undefined, text, key, ctl.signal)
      if (controller.current !== ctl) return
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
      void cache.invalidateQueries({ queryKey: ['conversations', identity.scope] })
      void cache.invalidateQueries({ queryKey: historyKey })
      if (origin === path.current && !id)
        navigate('/chat/' + encodeURIComponent(result.conversation_id), { replace: true })
    } catch (e) {
      if (controller.current !== ctl) return
      const ambiguous =
        !identity.demo && (ctl.signal.aborted || !(e instanceof ApiError) || e.status >= 500)
      const error = ambiguous
        ? 'Delivery is unconfirmed. Check the conversation before starting another turn.'
        : ctl.signal.aborted
          ? 'Request cancelled. Your draft is ready.'
          : problem(e)
      setFailures((prev) => ({ ...prev, [id]: { text, key, error, uncertain: ambiguous } }))
      if (id) void cache.invalidateQueries({ queryKey: ['messages', identity.scope, id] })
    } finally {
      if (controller.current === ctl) {
        controller.current = null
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
        cancel: () => controller.current?.abort(),
        reset,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}
