// The colored status badge (Queued, Processing, Ready) and how often to re-check it.
import type { DocumentItem } from '../../../shared/types/workspace'

export const isProcessing = (doc: DocumentItem) =>
  doc.status === 'Queued' || doc.status === 'Processing'
export const pollInterval = (count: number) => Math.min(1000 * 2 ** Math.min(count, 4), 15000)

export const badge = 'inline-flex rounded-[20px] px-[9px] py-[3px] text-[0.82rem] font-semibold'
const tones: Record<string, string> = {
  Ready: 'bg-[#e5f3de] text-[#375e34]',
  Approved: 'bg-[#e5f3de] text-[#375e34]',
  Queued: 'bg-[#fff0d1] text-[#795b27]',
  Processing: 'bg-[#fff0d1] text-[#795b27]',
}
export const tone = (status: string) => tones[status] || 'bg-[#e9eddf] text-[#54634b]'

export function IngestionStatus({ status }: { status: string }) {
  return <span className={badge + ' ' + tone(status)}>{status}</span>
}
