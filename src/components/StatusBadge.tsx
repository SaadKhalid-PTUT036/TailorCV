import type { ApplicationStatus } from '../types/database'

const styles: Record<ApplicationStatus, string> = {
  Saved: 'bg-gray-100 text-gray-700',
  Applied: 'bg-blue-50 text-blue-700',
  Interview: 'bg-purple-50 text-purple-700',
  Offer: 'bg-green-50 text-green-700',
  Rejected: 'bg-red-50 text-red-600',
}

export default function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`badge ${styles[status]}`}>{status}</span>
  )
}
