import clsx from 'clsx'
import type { AgentRunStatus } from '../types'

const statusConfig: Record<
  AgentRunStatus,
  { label: string; color: string; dot: string }
> = {
  pending: {
    label: 'Pending',
    color: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
  },
  planning: {
    label: 'Planning',
    color: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500 animate-pulse',
  },
  coding: {
    label: 'Coding',
    color: 'bg-violet-50 text-violet-700 ring-violet-200',
    dot: 'bg-violet-500 animate-pulse',
  },
  testing: {
    label: 'Testing',
    color: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500 animate-pulse',
  },
  creating_pr: {
    label: 'Creating PR',
    color: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dot: 'bg-indigo-500 animate-pulse',
  },
  completed: {
    label: 'Completed',
    color: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  failed: {
    label: 'Failed',
    color: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
  cancelled: {
    label: 'Cancelled',
    color: 'bg-gray-50 text-gray-600 ring-gray-200',
    dot: 'bg-gray-400',
  },
}

interface StatusBadgeProps {
  status: AgentRunStatus
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full font-medium ring-1 ring-inset',
        config.color,
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      )}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full', config.dot)} />
      {config.label}
    </span>
  )
}

export function getStatusProgress(status: AgentRunStatus): number {
  const progress: Record<AgentRunStatus, number> = {
    pending: 5,
    planning: 20,
    coding: 50,
    testing: 75,
    creating_pr: 90,
    completed: 100,
    failed: 100,
    cancelled: 100,
  }
  return progress[status]
}
