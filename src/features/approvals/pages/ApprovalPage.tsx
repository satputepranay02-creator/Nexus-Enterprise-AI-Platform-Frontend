// Reads the approval id from the URL and shows its details.
import { useParams } from 'react-router-dom'
import { ApprovalDetails } from '../components/ApprovalDetails'

export function ApprovalPage() {
  const { approvalId = '' } = useParams()
  return <ApprovalDetails id={approvalId} />
}
