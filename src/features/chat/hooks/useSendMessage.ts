// Lets any component read chat state (drafts, errors, sending) from ChatProvider.
import { createContext, useContext } from 'react'
import type { ChatState } from '../types'

export const ChatContext = createContext<ChatState | null>(null)
// Drafts, pending state and the single-flight send action shared by every chat route.
export const useSendMessage = () => useContext(ChatContext)!
