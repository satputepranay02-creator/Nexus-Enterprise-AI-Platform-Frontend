import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { Dialog, DialogActions } from '../../../shared/components/Dialog'
import { ErrorState } from '../../../shared/components/ErrorState'
import { LoadingState } from '../../../shared/components/LoadingState'
import { Button } from '../../../shared/components/Button'
import { validateFile } from '../files'

export function DocumentUploader({ close }: { close: () => void }) {
  const { api, identity } = useWorkspace()
  const cache = useQueryClient()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [hover, setHover] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const mutation = useMutation({
    mutationFn: (f: File) => api.upload!(f),
    onSuccess: (d) => {
      void cache.invalidateQueries({ queryKey: ['documents', identity.scope] })
      close()
      navigate('/documents/' + encodeURIComponent(d.id))
    },
  })
  function select(f?: File) {
    if (!f) return
    const issue = validateFile(f)
    setError(issue)
    setFile(issue ? null : f)
  }
  return (
    <Dialog
      title="Upload document"
      onClose={() => {
        if (!mutation.isPending) close()
      }}
    >
      <p>Choose a PDF, DOCX, or TXT file up to 10 MB.</p>
      <div
        className={
          'grid place-items-center gap-2.5 rounded-[10px] border border-dashed border-[#93ac86] px-3.5 py-[26px] ' +
          (hover ? 'bg-[#e6f4d6]' : 'bg-[#f5f8f1]')
        }
        onDragOver={(e) => {
          e.preventDefault()
          setHover(true)
        }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault()
          setHover(false)
          if (!mutation.isPending) select(e.dataTransfer.files[0])
        }}
      >
        <Upload />
        <strong className="max-w-full [overflow-wrap:anywhere]">
          {file?.name || 'Drop a document here'}
        </strong>
        <Button type="button" disabled={mutation.isPending} onClick={() => input.current?.click()}>
          Choose file
        </Button>
        <input
          aria-label="Document file"
          ref={input}
          hidden
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => select(e.target.files?.[0])}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      {mutation.isPending && <LoadingState text="Uploading document…" />}
      {mutation.isError && <ErrorState error={mutation.error} />}
      <DialogActions>
        <Button disabled={mutation.isPending} onClick={close}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!file || mutation.isPending}
          onClick={() => file && mutation.mutate(file)}
        >
          Upload
        </Button>
      </DialogActions>
    </Dialog>
  )
}
