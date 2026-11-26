// A fake backend that keeps sample documents, chats and approvals in memory. Used in demo mode.
import { ApiError } from '../shared/api/errors'
import type { ChatResponse } from '../shared/api/generated/openapi'
import type {
  Approval,
  Conversation,
  DocumentItem,
  Summary,
  Workspace,
} from '../shared/types/workspace'

import { validateFile } from '../features/documents/files'
import { prompts } from '../features/chat/prompts'
// Sample documents: [id, title, topic, text]. Answers in demo mode quote this text.
const sources = [
  [
    'handbook',
    'Employee handbook',
    'People operations',
    'Employees receive 20 days of annual leave. Submit requests through the people portal at least five working days in advance. Your manager reviews the request before it appears on the team calendar.',
  ],
  [
    'roadmap',
    'Q4 product roadmap',
    'Product strategy',
    'The Q4 roadmap prioritizes workspace search, simpler onboarding, and reliability. The product team will measure search success and time to first answer before expanding the rollout.',
  ],
  [
    'onboarding',
    'New hire onboarding guide',
    'People operations',
    'During week one, activate your accounts, complete security training, meet your onboarding buddy, and agree on a 30-day plan with your manager.',
  ],
  [
    'security',
    'Information security policy',
    'Security',
    'Request access through the service desk. A resource owner must approve access to restricted documents. Permissions are reviewed quarterly.',
  ],
]
const now = () => new Date().toISOString()
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString()
// Pauses like a real network call would. Stops early with an error if the request is cancelled.
const wait = (milliseconds: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted()
    const finish = () => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }
    const timer = setTimeout(finish, milliseconds)
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    signal?.addEventListener('abort', abort, { once: true })
  })
// Acts like a "404 Not Found" from a real server when the item doesn't exist.
function required<T>(item: T | undefined): T {
  if (!item) throw new ApiError(404)
  return item
}
// Common words ignored when matching a question to a document.
const stopWords = new Set(
  'a an the what is are in of for on our should do their to and how i can week find summarize please me'.split(
    ' ',
  ),
)
// Builds a fake Workspace with the same functions as liveWorkspace.ts.
// All data lives in the variables below, so reloading the page resets it.
export function createDemo(): Workspace {
  const docs: DocumentItem[] = sources.map(([id, title, , excerpt], index) => ({
    id,
    title,
    kind: 'PDF',
    uploaded: hoursAgo(28 + index * 24),
    uploader: 'Alex Morgan',
    status: 'Ready',
    excerpt,
  }))
  const jobs = new Map<string, number>() // document id -> time its upload started
  const conversations = new Map<string, Conversation>() // chat id -> all its messages
  const summaries = new Map<string, Summary>() // chat id -> title and last update (for lists)
  const receipts = new Map<string, ChatResponse>() // retry key -> reply already sent for it
  const ratings = new Map<string, { rating: number; comment: string }>()
  const approvals: Approval[] = [
    {
      id: 'review-access',
      operation: 'Grant document access',
      target: 'Q4 product roadmap',
      creator: 'Jordan Lee',
      reason: 'Product operations requested read access for a quarterly planning review.',
      parameters: { document: 'roadmap', permission: 'read', recipient: 'Product operations' },
      fingerprint: 'demo-roadmap-read-v1',
      expires: new Date(Date.now() + 86400000).toISOString(),
      status: 'Pending',
    },
  ]
  // Simple fake "search": returns ready documents sorted by how many of the
  // question's words they contain. Documents with no matching words are dropped.
  function rank(input: string) {
    const words = [
      ...new Set(
        input
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, ' ')
          .split(/\s+/)
          .filter((word) => word && !stopWords.has(word)),
      ),
    ]
    return docs
      .filter((doc) => doc.status === 'Ready' && doc.excerpt)
      .map((doc) => ({
        doc,
        score: words.filter((word) => (doc.title + ' ' + doc.excerpt).toLowerCase().includes(word))
          .length,
      }))
      .filter((match) => match.score)
      .sort((a, b) => b.score - a.score)
      .map((match) => match.doc)
  }
  // Adds a question and its fake answer to a chat. The answer is the best-matching
  // document's text, with that document listed as the source.
  function append(
    id: string,
    text: string,
    source: DocumentItem | undefined,
    time: string,
    title?: string,
  ) {
    const conversation = conversations.get(id) || { id, messages: [] }
    const answer =
      source?.excerpt ||
      'The sample documents do not contain a matching passage. Try asking about annual leave, the Q4 roadmap, onboarding, or access permissions.'
    const citations = source
      ? [
          {
            title: source.title,
            document_id: source.id,
            chunk_id: source.id + '-intro',
            snippet: source.excerpt,
          },
        ]
      : []
    conversation.messages.push(
      { id: crypto.randomUUID(), role: 'user', content: text, created_at: time },
      { id: crypto.randomUUID(), role: 'assistant', content: answer, created_at: time, citations },
    )
    conversations.set(id, conversation)
    summaries.set(id, {
      id,
      title: summaries.get(id)?.title || title || text.slice(0, 72),
      updated: time,
    })
    return { conversation_id: id, answer, status: 'completed', citations }
  }
  // Three sample chats so the history list isn't empty at the start.
  append('leave-policy', prompts[0].text, docs[0], hoursAgo(1), 'Annual leave policy overview')
  append('quarterly-priorities', prompts[1].text, docs[1], hoursAgo(5), 'Q4 product priorities')
  append(
    'onboarding-checklist',
    prompts[2].text,
    docs[2],
    hoursAgo(26),
    'New hire onboarding checklist',
  )
  // Fakes document processing after upload: Queued for 1.2 s, Processing until 4.2 s, then Ready.
  function refreshJobs() {
    for (const doc of docs) {
      const started = jobs.get(doc.id)
      if (started !== undefined)
        doc.status =
          Date.now() - started < 1200
            ? 'Queued'
            : Date.now() - started < 4200
              ? 'Processing'
              : 'Ready'
    }
  }
  // Finds an approval request and marks it Expired if its deadline has passed.
  function review(id: string) {
    const approval = required(approvals.find((item) => item.id === id))
    if (approval.status === 'Pending' && Date.parse(approval.expires) <= Date.now())
      approval.status = 'Expired'
    return approval
  }
  // The Workspace functions pages call. structuredClone hands back a copy, so a page
  // can't change the stored data by accident (a real server works the same way).
  return {
    async recent(signal) {
      await wait(80, signal)
      return [...summaries.values()].sort((a, b) => b.updated.localeCompare(a.updated))
    },
    async conversation(id, signal) {
      await wait(100, signal)
      return structuredClone(required(conversations.get(id)))
    },
    async send(id, text, key, signal) {
      await wait(480, signal)
      // Same retry key as before? Return the earlier reply instead of saving the message twice.
      const previous = receipts.get(key)
      if (previous) return previous
      if (id) required(conversations.get(id))
      refreshJobs()
      const result = append(id || crypto.randomUUID(), text, rank(text)[0], now())
      receipts.set(key, result)
      return result
    },
    async removeConversation(id) {
      await wait(120)
      required(conversations.get(id))
      conversations.delete(id)
      summaries.delete(id)
    },
    async search(query, signal) {
      await wait(180, signal)
      refreshJobs()
      return rank(query).map((doc) => ({
        title: doc.title,
        document_id: doc.id,
        chunk_id: doc.id + '-intro',
        snippet: doc.excerpt!,
      }))
    },
    async feedback(id, rating, comment, messageId) {
      await wait(120)
      const conversation = required(conversations.get(id))
      required(
        conversation.messages.find(
          (message) => message.id === messageId && message.role === 'assistant',
        ),
      )
      ratings.set(id + '/' + messageId, { rating, comment })
    },
    async documents(signal) {
      await wait(80, signal)
      refreshJobs()
      return structuredClone(docs)
    },
    async document(id, signal) {
      await wait(80, signal)
      refreshJobs()
      return structuredClone(required(docs.find((doc) => doc.id === id)))
    },
    async upload(file) {
      if (validateFile(file)) throw new ApiError(422)
      await wait(320)
      const id = crypto.randomUUID()
      const kind = file.name.split('.').pop()!.toUpperCase()
      const doc: DocumentItem = {
        id,
        title: file.name,
        kind,
        uploaded: now(),
        uploader: 'Alex Morgan',
        status: 'Queued',
        job: crypto.randomUUID(),
      }
      if (kind === 'TXT') doc.excerpt = (await file.slice(0, 4096).text()).slice(0, 1100)
      docs.unshift(doc)
      jobs.set(id, Date.now())
      return structuredClone(doc)
    },
    async removeDocument(id) {
      await wait(100)
      const index = docs.findIndex((doc) => doc.id === id)
      if (index < 0) throw new ApiError(404)
      docs.splice(index, 1)
      jobs.delete(id)
    },
    async approvals(signal) {
      await wait(100, signal)
      return approvals.map((approval) => structuredClone(review(approval.id)))
    },
    async approval(id, signal) {
      await wait(100, signal)
      return structuredClone(review(id))
    },
    async decide(item, approved) {
      await wait(160)
      const approval = review(item.id)
      if (
        approval.status !== 'Pending' ||
        approval.fingerprint !== item.fingerprint ||
        approval.operation !== item.operation
      )
        throw new ApiError(409)
      approval.status = approved ? 'Approved' : 'Rejected'
    },
  }
}
