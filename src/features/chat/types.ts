// Types for the chat state shared through ChatProvider.
export interface Failure {
  text: string
  key: string
  error: string
  uncertain: boolean
}
export interface ChatState {
  drafts: Record<string, string>
  edit: (id: string, text: string) => void
  active: string | null
  failures: Record<string, Failure>
  send: (id: string, text: string) => Promise<void>
  cancel: () => void
  reset: (id: string) => void
}
