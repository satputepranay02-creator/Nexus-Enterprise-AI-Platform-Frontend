// The page listing approval requests.
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck, ChevronRight } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import {
  listPanel,
  Page,
  PageTitle,
  recordClass,
  recordIcon,
  recordTitle,
} from '../../../shared/components/Page'
import { LoadingState } from '../../../shared/components/LoadingState'
import { ErrorState } from '../../../shared/components/ErrorState'
import { EmptyText } from '../../../shared/components/EmptyState'

export function ApprovalsPage() {
  const { api, identity } = useWorkspace()
  const items = useQuery({
    queryKey: ['approvals', identity.scope],
    queryFn: ({ signal }) => api.approvals!(signal),
    refetchInterval: 30000,
  })
  return (
    <Page>
      <PageTitle
        kicker="GOVERNANCE"
        title="Approvals"
        description="Review operations that require your authorization."
      />
      {items.isPending ? (
        <LoadingState />
      ) : items.isError ? (
        <ErrorState error={items.error} />
      ) : (
        <div className={listPanel}>
          {items.data.map((approval) => (
            <Link
              className={recordClass}
              to={'/approvals/' + encodeURIComponent(approval.id)}
              key={approval.id}
            >
              <span className={recordIcon}>
                <ShieldCheck size={19} />
              </span>
              <strong className={recordTitle}>
                {approval.operation}
                <small className="font-normal">
                  {approval.target} · {approval.creator}
                </small>
              </strong>
              <span className="inline-flex rounded-[20px] bg-[#e9eddf] px-[9px] py-[3px] text-[0.82rem] font-semibold text-[#54634b]">
                {approval.status}
              </span>
              <ChevronRight size={15} />
            </Link>
          ))}
          {!items.data.length && (
            <div className="px-[17px]">
              <EmptyText>No approval requests.</EmptyText>
            </div>
          )}
        </div>
      )}
    </Page>
  )
}
