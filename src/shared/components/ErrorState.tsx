// Red error boxes shown when something fails.
import type { ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import { ApiError, problem } from '../api/errors'

export const errorClass =
  'flex items-center gap-[0.6rem] rounded-[9px] border border-[#e6c4b9] bg-[#fff0e9] px-[15px] py-3 text-[#75331e]'

export function ErrorState({ error }: { error: unknown }) {
  return (
    <div role="alert" className={errorClass}>
      <AlertCircle size={18} />
      <div>
        {problem(error)}
        {error instanceof ApiError && error.requestId && (
          <small>Request ID {error.requestId}</small>
        )}
      </div>
    </div>
  )
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className={errorClass}>
      {children}
    </div>
  )
}
