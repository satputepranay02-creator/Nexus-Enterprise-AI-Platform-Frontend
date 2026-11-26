import { z } from 'zod'
import type { HttpClient } from '../../../shared/api/client'
import type { ApprovalDecisionRequest } from '../../../shared/api/generated/openapi'
import type { Approval } from '../../../shared/types/workspace'

// Proposed contracts: GET /approvals and GET /approvals/{id}. The decision route exists.
const approval = z.object({
  id: z.string(),
  operation: z.string(),
  target: z.string(),
  requested_by: z.string(),
  reason: z.string(),
  arguments: z.record(z.unknown()),
  arguments_fingerprint: z.string(),
  expires_at: z.string(),
  status: z.enum(['pending', 'approved', 'rejected', 'expired']),
})
const labels = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  expired: 'Expired',
} as const
const encode = encodeURIComponent

function toItem(a: z.infer<typeof approval>): Approval {
  return {
    id: a.id,
    operation: a.operation,
    target: a.target,
    creator: a.requested_by,
    reason: a.reason,
    parameters: a.arguments,
    fingerprint: a.arguments_fingerprint,
    expires: a.expires_at,
    status: labels[a.status],
  }
}

export async function listApprovals(request: HttpClient, signal?: AbortSignal) {
  return z
    .object({ items: z.array(approval) })
    .parse(await request('approvals', 'approval.list', { signal }))
    .items.map(toItem)
}

export async function getApproval(request: HttpClient, id: string, signal?: AbortSignal) {
  return toItem(approval.parse(await request('approvals/' + encode(id), 'approval.read', { signal })))
}

export async function decideApproval(request: HttpClient, item: Approval, approved: boolean) {
  const body: ApprovalDecisionRequest = {
    approved,
    operation: item.operation,
    arguments_fingerprint: item.fingerprint,
  }
  await request('approvals/' + encode(item.id) + '/decision', 'approval.decide', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
