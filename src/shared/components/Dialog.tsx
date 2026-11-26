// A popup window (modal) with a title and close button.
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'

const dialogBox =
  'm-auto w-[min(92vw,470px)] rounded-[14px] border border-line bg-[#fbfcf8] p-6 text-ink shadow-[0_16px_70px_#14231630] backdrop:bg-[#14221970] [&_p]:my-3.5 [&_p]:text-muted'

export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={dialogBox}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={id} className="text-[1.34rem]">
          {title}
        </h2>
        <Button variant="icon" className="-mr-1" aria-label="Close dialog" onClick={onClose}>
          <X size={19} />
        </Button>
      </div>
      {children}
    </dialog>
  )
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="mt-[18px] flex items-center justify-end gap-2">{children}</div>
}
