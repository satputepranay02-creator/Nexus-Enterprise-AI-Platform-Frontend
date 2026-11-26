// The table of documents.
import { Link } from 'react-router-dom'
import { ChevronRight, FileText } from 'lucide-react'
import type { DocumentItem } from '../../../shared/types/workspace'
import { when } from '../../../shared/lib/dates'
import { panel, recordIcon } from '../../../shared/components/Page'
import { IngestionStatus } from './IngestionStatus'

const cell = 'px-[17px] py-[13px] max-sm:px-3 max-sm:py-2.5'
const optional = ' max-sm:hidden'

export function DocumentTable({ items }: { items: DocumentItem[] }) {
  return (
    <div className={panel + ' overflow-x-auto'}>
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Workspace documents</caption>
        <thead className="bg-[#f0f3eb] text-[0.78rem] text-[#586651]">
          <tr>
            <th className={cell}>Document</th>
            <th className={cell + optional}>Uploaded</th>
            <th className={cell}>Status</th>
            <th className={cell + optional}>
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody className="text-[0.9rem] [&_td]:border-t [&_td]:border-line">
          {items.map((doc) => (
            <tr key={doc.id}>
              <td className={cell}>
                <Link
                  className="flex items-center gap-3 font-semibold text-ink hover:underline max-sm:gap-[7px]"
                  to={'/documents/' + encodeURIComponent(doc.id)}
                >
                  <span className={recordIcon}>
                    <FileText size={18} />
                  </span>
                  <span>
                    {doc.title}
                    <small className="font-normal">
                      {doc.kind}
                      {doc.uploader && ' · ' + doc.uploader}
                    </small>
                  </span>
                </Link>
              </td>
              <td className={cell + optional}>{when(doc.uploaded)}</td>
              <td className={cell}>
                <IngestionStatus status={doc.status} />
              </td>
              <td className={cell + optional}>
                <ChevronRight size={15} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
