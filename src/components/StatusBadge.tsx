import type { RecordStatus } from '@/types';
import { STATUS_LABELS } from '@/types';

interface StatusBadgeProps {
  status: RecordStatus;
  size?: 'sm' | 'md';
}

const statusStyles: Record<RecordStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending_review: 'bg-yellow-100 text-yellow-700',
  reviewing: 'bg-yellow-100 text-yellow-700',
  rejected_by_reviewer: 'bg-red-100 text-red-700',
  pending_approval: 'bg-blue-100 text-blue-700',
  approving: 'bg-blue-100 text-blue-700',
  rejected_by_manager: 'bg-red-100 text-red-700',
  approved: 'bg-green-100 text-green-700',
  distributed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm';

  return (
    <span className={`badge ${statusStyles[status]} ${sizeClass}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
