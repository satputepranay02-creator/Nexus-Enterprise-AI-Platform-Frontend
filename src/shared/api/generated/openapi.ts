// Generated from contracts/fastapi.openapi.json.
export interface ApprovalDecisionRequest {
  approved: boolean
  arguments_fingerprint: string
  operation: string
}

export interface ChatRequest {
  conversation_id?: string | null
  message: string
}

export interface ChatResponse {
  answer: string
  citations?: Array<CitationResponse>
  conversation_id: string
  status: string
}

export interface CitationResponse {
  chunk_id: string
  document_id: string
  snippet?: string
  title: string
}

export interface ConversationResponse {
  id: string
  messages: Array<MessageResponse>
}

export interface CreateDocumentRequest {
  allowed_roles?: Array<string>
  mime_type: string
  object_key: string
  title: string
}

export interface DocumentResponse {
  allowed_roles: Array<string>
  id: string
  mime_type: string
  title: string
  version: number
}

export interface FeedbackRequest {
  comment?: string | null
  conversation_id: string
  rating: 1 | -1
}

export interface HTTPValidationError {
  detail?: Array<ValidationError>
}

export interface MessageResponse {
  citations?: Array<CitationResponse>
  content: string
  created_at: string
  role: string
}

export interface SearchCard {
  chunk_id: string
  document_id: string
  page?: number | null
  score?: number | null
  snippet: string
  title?: string | null
}

export interface SearchResponse {
  query: string
  results: Array<SearchCard>
}

export interface ValidationError {
  ctx?: unknown
  input?: unknown
  loc: Array<string | number>
  msg: string
  type: string
}

export const operations = [
  "GET /api/v1/conversations/{conversation_id}",
  "GET /api/v1/search",
  "GET /health",
  "POST /api/v1/approvals/{approval_id}/decision",
  "POST /api/v1/chat",
  "POST /api/v1/documents",
  "POST /api/v1/feedback"
] as const
