// A spinner with a "Loading..." message.
import { LoaderCircle } from 'lucide-react'

export function LoadingState({ text = 'Loading…' }: { text?: string }) {
  return (
    <p role="status" className="flex items-center gap-[0.6rem] py-3.5 text-muted">
      <LoaderCircle className="motion-safe:animate-spin" size={16} />
      {text}
    </p>
  )
}
