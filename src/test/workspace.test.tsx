import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ConversationRows } from '../features/conversations'
import { ErrorState } from '../shared/components/ErrorState'
import { ApiError } from '../shared/api/errors'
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
