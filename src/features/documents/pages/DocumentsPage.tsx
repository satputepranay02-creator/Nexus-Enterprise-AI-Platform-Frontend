// The page listing all documents, with an Upload button.
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Upload, FolderOpen } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { Page, PageTitle } from '../../../shared/components/Page'
import { LoadingState } from '../../../shared/components/LoadingState'
import { ErrorState } from '../../../shared/components/ErrorState'
import { EmptyState } from '../../../shared/components/EmptyState'
import { Button } from '../../../shared/components/Button'
import { isProcessing, pollInterval } from '../components/IngestionStatus'
import { DocumentTable } from '../components/DocumentTable'
import { DocumentUploader } from '../components/DocumentUploader'

export function DocumentsPage() {
  const { api, identity } = useWorkspace()
  const [upload, setUpload] = useState(false)
  const docs = useQuery({
    queryKey: ['documents', identity.scope],
    queryFn: ({ signal }) => api.documents!(signal),
    refetchInterval: (query) =>
      query.state.data?.some(isProcessing) ? pollInterval(query.state.dataUpdateCount) : false,
  })
  return (
    <Page>
      <div className="flex items-center justify-between gap-3 max-sm:flex-col max-sm:items-start">
        <PageTitle
          kicker="KNOWLEDGE"
          title="Documents"
          description="Manage the sources available to your workspace."
        />
        <Button variant="primary" className="whitespace-nowrap" onClick={() => setUpload(true)}>
          <Upload size={17} />
          Upload document
        </Button>
      </div>
      {docs.isPending ? (
        <LoadingState />
      ) : docs.isError ? (
        <ErrorState error={docs.error} />
      ) : docs.data.length ? (
        <DocumentTable items={docs.data} />
      ) : (
        <EmptyState icon={<FolderOpen />} title="No documents yet">
          Upload a document to begin.
        </EmptyState>
      )}
      {upload && <DocumentUploader close={() => setUpload(false)} />}
    </Page>
  )
}
