// The page for one document: its details, processing status, and a Delete button.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { backLink, detailList, detailPanel, Page, PageTitle } from '../../../shared/components/Page'
import { LoadingState } from '../../../shared/components/LoadingState'
import { ErrorState } from '../../../shared/components/ErrorState'
import { Dialog, DialogActions } from '../../../shared/components/Dialog'
import { Button } from '../../../shared/components/Button'
import { when } from '../../../shared/lib/dates'
import { IngestionStatus, isProcessing, pollInterval } from '../components/IngestionStatus'

export function DocumentDetailsPage() {
  const { documentId: id = '' } = useParams()
  const { api, identity } = useWorkspace()
  const cache = useQueryClient()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const key = ['document', identity.scope, id]
  const documentQuery = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api.document!(id, signal),
    refetchInterval: (query) =>
      query.state.data && isProcessing(query.state.data)
        ? pollInterval(query.state.dataUpdateCount)
        : false,
  })
  const remove = useMutation({
    mutationFn: () => api.removeDocument!(id),
    onSuccess: () => {
      cache.removeQueries({ queryKey: key })
      void cache.invalidateQueries({ queryKey: ['documents', identity.scope] })
      void cache.invalidateQueries({ queryKey: ['search', identity.scope] })
      navigate('/documents', { replace: true })
    },
  })
  const doc = documentQuery.data
  return (
    <Page>
      <Link className={backLink} to="/documents">
        Documents
      </Link>
      {documentQuery.isPending ? (
        <LoadingState />
      ) : documentQuery.isError ? (
        <ErrorState error={documentQuery.error} />
      ) : (
        doc && (
          <>
            <PageTitle
              kicker="DOCUMENT DETAILS"
              title={doc.title}
              description={doc.kind + ' document'}
            />
            <div className={detailPanel}>
              <dl className={detailList}>
                <dt>Processing status</dt>
                <dd aria-live="polite">
                  <IngestionStatus status={doc.status} />
                </dd>
                {doc.uploader && (
                  <>
                    <dt>Uploaded by</dt>
                    <dd>{doc.uploader}</dd>
                  </>
                )}
                <dt>Upload time</dt>
                <dd>{when(doc.uploaded)}</dd>
                <dt>Document ID</dt>
                <dd>{doc.id}</dd>
                {doc.job && (
                  <>
                    <dt>Ingestion job</dt>
                    <dd>{doc.job}</dd>
                  </>
                )}
              </dl>
              {doc.excerpt && doc.status === 'Ready' && (
                <>
                  <h2>Source excerpt</h2>
                  <p className="mt-[11px] text-muted">{doc.excerpt}</p>
                </>
              )}
              <Button className="mt-[11px]" onClick={() => setConfirm(true)}>
                <Trash2 size={16} />
                Delete document
              </Button>
            </div>
          </>
        )
      )}
      {confirm && (
        <Dialog
          title="Delete document?"
          onClose={() => {
            if (!remove.isPending) setConfirm(false)
          }}
        >
          <p>Remove {doc?.title} from the workspace and search results?</p>
          {remove.isError && <ErrorState error={remove.error} />}
          <DialogActions>
            <Button disabled={remove.isPending} onClick={() => setConfirm(false)}>
              Keep document
            </Button>
            <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
              Delete document
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Page>
  )
}
