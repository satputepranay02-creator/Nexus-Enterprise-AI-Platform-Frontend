import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../shared/api/errors'
import { liveWorkspace } from '../app/liveWorkspace'
import { safeReturn } from '../shared/auth/auth'
import { validateFile } from '../features/documents/files'
const signal = new AbortController().signal
afterEach(() => vi.unstubAllGlobals())
describe('FastAPI transport', () => {
  it('sends the canonical contract and a single delivery key', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          conversation_id: 'server-issued',
          status: 'complete',
          answer: 'hello',
          citations: [],
        }),
      )
      // GET /conversations is not deployed yet: the list falls back to this sign-in's chats.
      .mockResolvedValue(new Response(null, { status: 404 }))
    vi.stubGlobal('fetch', fetch)
    const api = liveWorkspace('test', vi.fn())
    const answer = await api.send(undefined, 'question', 'request-key', signal)
    expect(answer.conversation_id).toBe('server-issued')
    expect(fetch).toHaveBeenCalledOnce()
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/v1/chat')
    expect(JSON.parse(init.body)).toEqual({ conversation_id: null, message: 'question' })
    expect(init.headers['Idempotency-Key']).toBe('request-key')
    expect(init.headers.Authorization).toBe('Bearer test')
    expect(init.signal).toBe(signal)
    expect(await api.recent()).toEqual([expect.objectContaining({ id: 'server-issued' })])
    expect(await liveWorkspace('different', vi.fn()).recent()).toEqual([])
  })
  it.each([401, 403, 404, 409, 413, 422, 429, 500])(
    'normalizes HTTP %i without leaking backend detail or replaying',
    async (status) => {
      const expired = vi.fn()
      const fetch = vi
        .fn()
        .mockResolvedValue(Response.json({ detail: 'internal stack' }, { status }))
      vi.stubGlobal('fetch', fetch)
      await expect(
        liveWorkspace('test', expired).send('id', 'message', 'key', signal),
      ).rejects.toMatchObject({ status, message: new ApiError(status).message })
      expect(fetch).toHaveBeenCalledOnce()
      expect(expired).toHaveBeenCalledTimes(status === 401 ? 1 : 0)
    },
  )
  it('uses conversation feedback and handles an empty success body', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)
    await liveWorkspace('test', vi.fn()).feedback('abc', -1, ' reason ')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      conversation_id: 'abc',
      rating: -1,
      comment: 'reason',
    })
  })
  it('rejects responses that drift from the generated contract', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ id: 'wrong', content: 'unexpected' })),
    )
    await expect(
      liveWorkspace('test', vi.fn()).send(undefined, 'hi', 'key', signal),
    ).rejects.toThrow()
  })
})
it('only restores workspace routes after sign-in', () => {
  expect(safeReturn('/chat/123')).toBe('/chat/123')
  expect(safeReturn('//example.org')).toBe('/chat')
})
it('checks empty, extension and size limits', () => {
  expect(validateFile(new File([], 'a.txt'))).toContain('content')
  expect(validateFile(new File(['ok'], 'a.exe'))).toContain('PDF')
  expect(validateFile(new File(['ok'], 'a.PDF'))).toBe('')
  expect(validateFile({ name: 'a.pdf', size: 11 * 1024 * 1024 } as File)).toContain('10 MB')
})
