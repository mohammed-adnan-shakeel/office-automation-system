import React from 'react';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status?: 'active' | 'inactive' | 'due' | 'advance' | 'paid';
  label?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const statusConfig: Record<
    'active' | 'inactive' | 'due' | 'advance' | 'paid',
    { className: string; text: string }
  > = {
    active: { className: 'status-active', text: 'Active' },
    inactive: { className: 'status-inactive', text: 'Inactive' },
    due: { className: 'status-due', text: 'Due' },
    advance: { className: 'status-advance', text: 'Advance' },
    paid: { className: 'status-active', text: 'Paid' },
  };

  // 🔐 SAFETY GUARD (this fixes the crash)
  if (!status || !(status in statusConfig)) {
    return (
      <span className={cn('status-badge', 'bg-gray-100 text-gray-500')}>
        Unknown
      </span>
    );
  }

  const config = statusConfig[status];

  return (
    <span className={cn('status-badge', config.className)}>
      {label || config.text}
    </span>
  );
};

export default StatusBadge;
