// The real backend: turns each Workspace function into a call to the FastAPI server.
import type { Summary, Workspace } from '../shared/types/workspace'
import { createHttpClient } from '../shared/api/client'
import { routeMissing } from '../shared/api/errors'
import { getMe } from '../shared/auth/permissions'
import { sendMessage } from '../features/chat/api/chat.api'
import {
  deleteConversation,
  getConversation,
  listConversations,
} from '../features/conversations/api/conversations.api'
import { searchDocuments } from '../features/search/api/search.api'
import { submitFeedback } from '../features/feedback/api/feedback.api'
import {
  deleteDocument,
  getDocument,
  listDocuments,
  uploadDocument,
} from '../features/documents/api/documents.api'
import {
  decideApproval,
  getApproval,
  listApprovals,
} from '../features/approvals/api/approvals.api'

// Pages never call fetch() directly. They call functions on this object (api.send,
// api.documents, ...). demoWorkspace.ts has the same functions with fake data, so
// the same pages work in both modes.
// `signal` lets React Query cancel a request when the page no longer needs it.
export function liveWorkspace(token: string, expired: () => void): Workspace {
  // Chats visited during this sign-in. Used only until GET /conversations exists.
  const summaries = new Map<string, Summary>()
  const request = createHttpClient(token, expired)
  return {
    me: (signal) => getMe(request, signal),
    async recent(signal) {
      try {
        return await listConversations(request, signal)
      } catch (error) {
        // The backend may not have the "list conversations" route yet.
        // In that case, show the chats remembered in `summaries` instead.
        if (!routeMissing(error)) throw error
        return [...summaries.values()].sort((a, b) => b.updated.localeCompare(a.updated))
      }
    },
    async conversation(id, signal) {
      const result = await getConversation(request, id, signal)
      // Remember this chat for the fallback list: first message as title, last message time.
      if (result.messages.length)
        summaries.set(id, {
          id,
          title: result.messages[0].content.slice(0, 72),
          updated: result.messages.at(-1)!.created_at,
        })
      return result
    },
    async send(id, message, key, signal) {
      const result = await sendMessage(request, id, message, key, signal)
      summaries.set(result.conversation_id, {
        id: result.conversation_id,
        title: summaries.get(result.conversation_id)?.title || message.slice(0, 72),
        updated: new Date().toISOString(),
      })
      return result
    },
    async removeConversation(id) {
      await deleteConversation(request, id)
      summaries.delete(id)
    },
    search: (query, signal) => searchDocuments(request, query, signal),
    feedback: (id, rating, comment) => submitFeedback(request, id, rating, comment),
    documents: (signal) => listDocuments(request, signal),
    document: (id, signal) => getDocument(request, id, signal),
    upload: (file) => uploadDocument(request, file),
    removeDocument: (id) => deleteDocument(request, id),
    approvals: (signal) => listApprovals(request, signal),
    approval: (id, signal) => getApproval(request, id, signal),
    decide: (item, approved) => decideApproval(request, item, approved),
  }
}
