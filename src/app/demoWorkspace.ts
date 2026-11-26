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
const hoursAgo = (n: number) => new Date(Date.now() - n * 3600000).toISOString()
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted()
    const finish = () => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }
    const timer = setTimeout(finish, ms)
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    signal?.addEventListener('abort', abort, { once: true })
  })
function required<T>(item: T | undefined): T {
  if (!item) throw new ApiError(404)
  return item
}
const stopWords = new Set(
  'a an the what is are in of for on our should do their to and how i can week find summarize please me'.split(
    ' ',
  ),
)
export function createDemo(): Workspace {
  const docs: DocumentItem[] = sources.map(([id, title, , excerpt], i) => ({
    id,
    title,
    kind: 'PDF',
    uploaded: hoursAgo(28 + i * 24),
    uploader: 'Alex Morgan',
    status: 'Ready',
    excerpt,
  }))
  const jobs = new Map<string, number>()
  const conversations = new Map<string, Conversation>()
  const summaries = new Map<string, Summary>()
  const receipts = new Map<string, ChatResponse>()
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
  function rank(input: string) {
    const words = [
      ...new Set(
        input
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, ' ')
          .split(/\s+/)
          .filter((w) => w && !stopWords.has(w)),
      ),
    ]
    return docs
      .filter((d) => d.status === 'Ready' && d.excerpt)
      .map((d) => ({
        d,
        score: words.filter((w) => (d.title + ' ' + d.excerpt).toLowerCase().includes(w)).length,
      }))
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.d)
  }
  function append(
    id: string,
    text: string,
    source: DocumentItem | undefined,
    time: string,
    title?: string,
  ) {
    const con = conversations.get(id) || { id, messages: [] }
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
    con.messages.push(
      { id: crypto.randomUUID(), role: 'user', content: text, created_at: time },
      { id: crypto.randomUUID(), role: 'assistant', content: answer, created_at: time, citations },
    )
    conversations.set(id, con)
    summaries.set(id, {
      id,
      title: summaries.get(id)?.title || title || text.slice(0, 72),
      updated: time,
    })
    return { conversation_id: id, answer, status: 'completed', citations }
  }
  append('leave-policy', prompts[0].text, docs[0], hoursAgo(1), 'Annual leave policy overview')
  append('quarterly-priorities', prompts[1].text, docs[1], hoursAgo(5), 'Q4 product priorities')
  append(
    'onboarding-checklist',
    prompts[2].text,
    docs[2],
    hoursAgo(26),
    'New hire onboarding checklist',
  )
  function refreshJobs() {
    for (const d of docs) {
      const started = jobs.get(d.id)
      if (started !== undefined)
        d.status =
          Date.now() - started < 1200
            ? 'Queued'
            : Date.now() - started < 4200
              ? 'Processing'
              : 'Ready'
    }
  }
  function review(id: string) {
    const a = required(approvals.find((x) => x.id === id))
    if (a.status === 'Pending' && Date.parse(a.expires) <= Date.now()) a.status = 'Expired'
    return a
  }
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
    async search(q, signal) {
      await wait(180, signal)
      refreshJobs()
      return rank(q).map((d) => ({
        title: d.title,
        document_id: d.id,
        chunk_id: d.id + '-intro',
        snippet: d.excerpt!,
      }))
    },
    async feedback(id, rating, comment, messageId) {
      await wait(120)
      const c = required(conversations.get(id))
      required(c.messages.find((m) => m.id === messageId && m.role === 'assistant'))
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
      return structuredClone(required(docs.find((d) => d.id === id)))
    },
    async upload(file) {
      if (validateFile(file)) throw new ApiError(422)
      await wait(320)
      const id = crypto.randomUUID()
      const kind = file.name.split('.').pop()!.toUpperCase()
      const d: DocumentItem = {
        id,
        title: file.name,
        kind,
        uploaded: now(),
        uploader: 'Alex Morgan',
        status: 'Queued',
        job: crypto.randomUUID(),
      }
      if (kind === 'TXT') d.excerpt = (await file.slice(0, 4096).text()).slice(0, 1100)
      docs.unshift(d)
      jobs.set(id, Date.now())
      return structuredClone(d)
    },
    async removeDocument(id) {
      await wait(100)
      const idx = docs.findIndex((d) => d.id === id)
      if (idx < 0) throw new ApiError(404)
      docs.splice(idx, 1)
      jobs.delete(id)
    },
    async approvals(signal) {
      await wait(100, signal)
      return approvals.map((a) => structuredClone(review(a.id)))
    },
    async approval(id, signal) {
      await wait(100, signal)
      return structuredClone(review(id))
    },
    async decide(item, approved) {
      await wait(160)
      const a = review(item.id)
      if (
        a.status !== 'Pending' ||
        a.fingerprint !== item.fingerprint ||
        a.operation !== item.operation
      )
        throw new ApiError(409)
      a.status = approved ? 'Approved' : 'Rejected'
    },
  }
}
