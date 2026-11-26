import { afterEach, describe, expect, it, vi } from 'vitest'
import { liveWorkspace } from '../app/liveWorkspace'

afterEach(() => vi.unstubAllGlobals())

// Route table: path -> response. Unlisted paths return 404 (route not deployed).
function backend(routes: Record<string, unknown>) {
  const fetch = vi.fn((url: string, _init?: RequestInit) => {
    void _init
    const path = url.replace('/api/v1/', '')
    return Promise.resolve(
      path in routes
        ? routes[path] === null
          ? new Response(null, { status: 204 })
          : Response.json(routes[path])
        : new Response(null, { status: 404 }),
    )
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}
const doc = {
  id: 'd1',
  title: 'Leave policy',
  mime_type: 'application/pdf',
  created_at: '2026-11-25T09:00:00Z',
  status: 'processing',
  job_id: 'j1',
}
const approval = {
  id: 'a1',
  operation: 'Grant access',
  target: 'Roadmap',
  requested_by: 'Jordan',
  reason: 'Planning',
  arguments: { permission: 'read', days: 7 },
  arguments_fingerprint: 'fp1',
  expires_at: '2026-12-01T00:00:00Z',
  status: 'pending',
}

describe('proposed live endpoints', () => {
  it('reads capabilities from GET /me and ignores unknown ones', async () => {
    backend({ me: { display_name: 'Ada', capabilities: ['documents', 'admin'] } })
    expect(await liveWorkspace('t', vi.fn()).me!()).toEqual({
      name: 'Ada',
      capabilities: ['documents'],
    })
  })
  it('lists conversations from the API, or from this session while the route is missing', async () => {
    backend({ conversations: { items: [{ id: 'c1', title: null, updated_at: 'x' }] } })
    expect(await liveWorkspace('t', vi.fn()).recent()).toEqual([
      { id: 'c1', title: 'Untitled conversation', updated: 'x' },
    ])
    backend({})
    expect(await liveWorkspace('t', vi.fn()).recent()).toEqual([])
  })
  it('deletes a conversation with DELETE', async () => {
    const fetch = backend({ 'conversations/a%2Fb': null })
    await liveWorkspace('t', vi.fn()).removeConversation!('a/b')
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'DELETE' })
  })
  it('maps documents and reads ingestion status for unfinished jobs', async () => {
    backend({
      documents: { items: [doc] },
      'documents/d1': doc,
      'ingestion/jobs/j1': { status: 'completed' },
    })
    const api = liveWorkspace('t', vi.fn())
    expect((await api.documents!())[0]).toMatchObject({ kind: 'PDF', status: 'Processing' })
    expect(await api.document!('d1')).toMatchObject({ status: 'Ready', job: 'j1' })
  })
  it('uploads a document as multipart without a JSON content type', async () => {
    const fetch = backend({ documents: { ...doc, status: 'queued' } })
    const result = await liveWorkspace('t', vi.fn()).upload!(new File(['hi'], 'a.pdf'))
    const init = fetch.mock.calls[0][1] as RequestInit & { headers: object }
    expect(init.body).toBeInstanceOf(FormData)
    expect(init.headers).not.toHaveProperty('Content-Type')
    expect(result.status).toBe('Queued')
  })
  it('maps approvals and sends the bound decision contract', async () => {
    const fetch = backend({ approvals: { items: [approval] }, 'approvals/a1/decision': null })
    const api = liveWorkspace('t', vi.fn())
    const [item] = await api.approvals!()
    expect(item).toMatchObject({ creator: 'Jordan', fingerprint: 'fp1', status: 'Pending' })
    await api.decide!(item, false)
    expect(JSON.parse(String(fetch.mock.calls[1][1]!.body))).toEqual({
      approved: false,
      operation: 'Grant access',
      arguments_fingerprint: 'fp1',
    })
  })
})
