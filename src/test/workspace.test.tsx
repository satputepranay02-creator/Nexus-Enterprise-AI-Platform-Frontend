import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ConversationRows } from '../features/conversations'
import { ErrorState } from '../shared/components/ErrorState'
import { ApiError } from '../shared/api/errors'
import { createDemo } from '../app/demoWorkspace'
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
it('renders identical inaccessible states for forbidden and missing items', () => {
  const view = render(<ErrorState error={new ApiError(403)} />)
  const before = screen.getByRole('alert').textContent
  view.rerender(<ErrorState error={new ApiError(404)} />)
  expect(screen.getByRole('alert').textContent).toBe(before)
})
it('uses an encoded conversation ID and text for titles', () => {
  render(
    <MemoryRouter>
      <ConversationRows items={[{ id: 'a/b', title: '<test>', updated: '2026-11-25T09:00:00Z' }]} />
    </MemoryRouter>,
  )
  expect(screen.getByRole('link').getAttribute('href')).toBe('/chat/a%2Fb')
  expect(screen.getByText('<test>')).toBeTruthy()
})
it('deduplicates a retried demo turn and keeps sessions isolated', async () => {
  const api = createDemo()
  const signal = new AbortController().signal
  const first = await api.send(undefined, 'roadmap', 'key', signal)
  const retry = await api.send(undefined, 'roadmap', 'key', signal)
  expect(retry).toEqual(first)
  expect((await api.conversation(first.conversation_id)).messages).toHaveLength(2)
  await expect(createDemo().conversation(first.conversation_id)).rejects.toMatchObject({
    status: 404,
  })
})
it('requires a pending bound approval and rejects a stale decision', async () => {
  const api = createDemo()
  const [item] = await api.approvals!()
  await expect(api.decide!({ ...item, fingerprint: 'outdated' }, true)).rejects.toMatchObject({
    status: 409,
  })
  await api.decide!(item, true)
  await expect(api.decide!(item, false)).rejects.toMatchObject({ status: 409 })
})
it('aborts before a demo send takes effect', async () => {
  const api = createDemo()
  const controller = new AbortController()
  const before = await api.recent()
  const send = api.send(undefined, 'roadmap', 'key', controller.signal)
  controller.abort()
  await expect(send).rejects.toMatchObject({ name: 'AbortError' })
  expect(await api.recent()).toEqual(before)
})
