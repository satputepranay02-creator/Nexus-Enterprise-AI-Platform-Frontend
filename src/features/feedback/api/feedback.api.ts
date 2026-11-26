// Sends a thumbs up/down rating to the backend.
import type { HttpClient } from '../../../shared/api/client'
import type { FeedbackRequest } from '../../../shared/api/generated/openapi'

export async function submitFeedback(
  request: HttpClient,
  id: string,
  rating: 1 | -1,
  comment: string,
) {
  const body: FeedbackRequest = { conversation_id: id, rating, comment: comment.trim() || null }
  await request('feedback', 'feedback.submit', { method: 'POST', body: JSON.stringify(body) })
}
