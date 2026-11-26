// Thumbs up / thumbs down buttons with an optional comment.
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ThumbsUp, ThumbsDown } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { Dialog, DialogActions } from '../../../shared/components/Dialog'
import { ErrorState } from '../../../shared/components/ErrorState'
import { Button } from '../../../shared/components/Button'

export function FeedbackButtons({ id, messageId }: { id: string; messageId?: string }) {
  const { api, identity } = useWorkspace()
  const [rating, setRating] = useState<1 | -1 | null>(null)
  const [comment, setComment] = useState('')
  const mutation = useMutation({
    mutationFn: (value: 1 | -1) => api.feedback(id, value, comment, messageId),
    onSuccess: () => setRating(null),
  })
  const label = identity.demo ? 'response' : 'conversation'
  if (identity.demo && !messageId) return null
  return (
    <div className="mt-2.5 flex items-center gap-[7px] text-[0.84rem] text-muted">
      {mutation.isSuccess ? (
        <small role="status">Feedback saved</small>
      ) : (
        <>
          <span>Rate this {label}</span>
          {([1, -1] as const).map((value) => (
            <button
              key={value}
              className="inline-flex p-[0.4rem] text-forest hover:brightness-96"
              aria-label={(value === 1 ? 'Helpful' : 'Not helpful') + ' ' + label}
              onClick={() => setRating(value)}
            >
              {value === 1 ? <ThumbsUp size={15} /> : <ThumbsDown size={15} />}
            </button>
          ))}
        </>
      )}
      {rating && (
        <Dialog
          title={'Rate this ' + label}
          onClose={() => {
            if (!mutation.isPending) setRating(null)
          }}
        >
          <p>{rating === 1 ? 'Helpful' : 'Not helpful'}</p>
          <label>
            Comment (optional)
            <textarea
              className="mt-1.5 block min-h-20 w-full rounded-lg border border-line p-2"
              maxLength={4000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          {mutation.isError && <ErrorState error={mutation.error} />}
          <DialogActions>
            <Button
              variant="primary"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(rating)}
            >
              Save feedback
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </div>
  )
}
