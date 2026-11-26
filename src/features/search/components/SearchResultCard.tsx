// One search result: document title and matching text.
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import type { SearchCard } from '../../../shared/api/generated/openapi'
import { panel } from '../../../shared/components/Page'

export function SearchResultCard({ result, canOpen }: { result: SearchCard; canOpen: boolean }) {
  return (
    <article className={panel + ' mt-3 space-y-[11px] p-[22px]'}>
      <div className="flex items-center gap-[0.6rem] text-[0.82rem] text-[#54634b]">
        <FileText size={16} />
        Document excerpt{result.page != null ? ' · Page ' + result.page : ''}
      </div>
      <h3>{result.title || result.document_id}</h3>
      <p className="text-muted">{result.snippet}</p>
      {canOpen && (
        <Link
          className="inline-block underline"
          to={'/documents/' + encodeURIComponent(result.document_id)}
        >
          View document
        </Link>
      )}
    </article>
  )
}
