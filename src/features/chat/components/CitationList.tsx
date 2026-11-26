// The "Sources" list under an assistant answer.
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import type { CitationResponse } from '../../../shared/api/generated/openapi'

export function CitationList({
  citations,
  canOpen,
}: {
  citations: CitationResponse[]
  canOpen: boolean
}) {
  return (
    <div className="mt-[15px] border-t border-line pt-2.5">
      <h3 className="text-[0.85rem]">Sources</h3>
      {citations.map((citation, index) => (
        <details className="mt-2" key={citation.chunk_id + index}>
          <summary className="cursor-pointer text-[0.88rem] text-forest">
            <FileText size={15} className="mr-[5px] align-middle" />
            {citation.title || citation.document_id}
          </summary>
          <p className="mt-[5px] text-[0.9rem]">
            {citation.snippet || 'Source document ' + citation.document_id}
          </p>
          {canOpen && (
            <Link
              className="mt-[5px] inline-block text-[0.9rem] underline"
              to={'/documents/' + encodeURIComponent(citation.document_id)}
            >
              Document details
            </Link>
          )}
        </details>
      ))}
    </div>
  )
}
