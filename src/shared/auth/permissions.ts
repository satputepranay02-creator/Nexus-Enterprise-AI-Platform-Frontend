// Loads which features the user may use (search, documents, approvals) and checks them.
import { z } from 'zod'
import type { HttpClient } from '../api/client'
import type { Capability, Identity, Me } from '../types/workspace'

const known: Capability[] = ['search', 'documents', 'approvals']
// Proposed contract: GET /api/v1/me. Visibility only; the backend still authorizes every call.
const me = z.object({ display_name: z.string().nullish(), capabilities: z.array(z.string()) })

export async function getMe(request: HttpClient, signal?: AbortSignal): Promise<Me> {
  const result = me.parse(await request('me', 'me.read', { signal }))
  return {
    name: result.display_name || undefined,
    capabilities: known.filter((capability) => result.capabilities.includes(capability)),
  }
}

export const can = (identity: Identity, capability: Capability) =>
  identity.capabilities.includes(capability)
