// The main data shapes (user, chat, document, approval) and the Workspace interface every backend must follow.
import type { ChatResponse, MessageResponse, SearchCard } from '../api/generated/openapi'
export type Capability = 'search' | 'documents' | 'approvals'
export type Department = 'Finance' | 'Technology'
export interface Identity {
  role: 'admin' | 'user'
  departments: Department[]
  scope: string
  name: string
  capabilities: Capability[]
}
export interface Summary {
  id: string
  title: string
  updated: string
}
export interface Message extends MessageResponse {
  id?: string
}
export interface Conversation {
  id: string
  messages: Message[]
}
export interface DocumentItem {
  id: string
  title: string
  kind: string
  uploaded: string
  uploader?: string
  status: 'Ready' | 'Queued' | 'Processing' | 'Failed'
  excerpt?: string
  job?: string
}
export interface Approval {
  id: string
  operation: string
  target: string
  creator: string
  reason: string
  parameters: Readonly<Record<string, unknown>>
  fingerprint: string
  expires: string
  status: 'Pending' | 'Approved' | 'Rejected' | 'Expired'
}
export interface Me {
  name?: string
  capabilities: Capability[]
}
export interface Workspace {
  me?(signal?: AbortSignal): Promise<Me>
  recent(signal?: AbortSignal): Promise<Summary[]>
  conversation(id: string, signal?: AbortSignal): Promise<Conversation>
  send(
    id: string | undefined,
    message: string,
    key: string,
    signal: AbortSignal,
  ): Promise<ChatResponse>
  search(query: string, signal?: AbortSignal): Promise<SearchCard[]>
  feedback(id: string, rating: 1 | -1, comment: string): Promise<void>
  removeConversation?(id: string): Promise<void>
  documents?(signal?: AbortSignal): Promise<DocumentItem[]>
  document?(id: string, signal?: AbortSignal): Promise<DocumentItem>
  upload?(file: File): Promise<DocumentItem>
  removeDocument?(id: string): Promise<void>
  approvals?(signal?: AbortSignal): Promise<Approval[]>
  approval?(id: string, signal?: AbortSignal): Promise<Approval>
  decide?(item: Approval, approved: boolean): Promise<void>
}
