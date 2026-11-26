import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useWorkspace } from '../../../shared/auth/session'
import {
  backLink,
  codeBlock,
  detailList,
  detailPanel,
  Page,
  PageTitle,
} from '../../../shared/components/Page'
import { LoadingState } from '../../../shared/components/LoadingState'
import { ErrorState } from '../../../shared/components/ErrorState'
import { Dialog, DialogActions } from '../../../shared/components/Dialog'
import { Button } from '../../../shared/components/Button'
import { when } from '../../../shared/lib/dates'
import type { Approval } from '../../../shared/types/workspace'

export function ApprovalDetails({ id }: { id: string }) {
  const { api, identity } = useWorkspace()
  const cache = useQueryClient()
  const [choice, setChoice] = useState<{ item: Approval; approved: boolean } | null>(null)
  const key = ['approval', identity.scope, id]
  const item = useQuery({ queryKey: key, queryFn: ({ signal }) => api.approval!(id, signal) })
  const a = item.data
  useEffect(() => {
    if (a?.status !== 'Pending') return
    const timer = setTimeout(
      () => {
        setChoice(null)
        void cache.invalidateQueries({ queryKey: ['approval', identity.scope, id] })
      },
      Math.max(0, Date.parse(a.expires) - Date.now()) + 10,
    )
    return () => clearTimeout(timer)
  }, [a, id, identity.scope, cache])
  const decision = useMutation({
    mutationFn: (v: NonNullable<typeof choice>) => api.decide!(v.item, v.approved),
    onSettled: () => {
      setChoice(null)
      void cache.invalidateQueries({ queryKey: key })
      void cache.invalidateQueries({ queryKey: ['approvals', identity.scope] })
    },
  })
  return (
    <Page>
      <Link className={backLink} to="/approvals">
        Approvals
      </Link>
      {item.isPending ? (
        <LoadingState />
      ) : item.isError ? (
        <ErrorState error={item.error} />
      ) : (
        a && (
          <>
            <PageTitle kicker="APPROVAL REQUEST" title={a.operation} description={a.reason} />
            <div className={detailPanel}>
              <dl className={detailList}>
                {Object.entries({
                  Target: a.target,
                  Requester: a.creator,
                  Expires: when(a.expires),
                  Status: a.status,
                }).map(([k, v]) => (
                  <div className="contents" key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <h2>Operation parameters</h2>
              <pre className={codeBlock}>{JSON.stringify(a.parameters, null, 2)}</pre>
              {a.status === 'Pending' && Date.parse(a.expires) > Date.now() && (
                <DialogActions>
                  <Button onClick={() => setChoice({ item: a, approved: false })}>Reject</Button>
                  <Button
                    variant="primary"
                    onClick={() => setChoice({ item: a, approved: true })}
                  >
                    Approve
                  </Button>
                </DialogActions>
              )}
              {decision.isError && <ErrorState error={decision.error} />}
            </div>
          </>
        )
      )}
      {choice && (
        <Dialog
          title={choice.approved ? 'Approve operation?' : 'Reject operation?'}
          onClose={() => {
            if (!decision.isPending) setChoice(null)
          }}
        >
          <p>
            {choice.item.operation} · {choice.item.target}
          </p>
          <pre className={codeBlock}>{JSON.stringify(choice.item.parameters, null, 2)}</pre>
          <DialogActions>
            <Button disabled={decision.isPending} onClick={() => setChoice(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={decision.isPending}
              onClick={() => decision.mutate(choice)}
            >
              Confirm {choice.approved ? 'approval' : 'rejection'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Page>
  )
}
