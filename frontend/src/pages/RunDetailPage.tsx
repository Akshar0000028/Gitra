import { useMutation, useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { formatDistanceToNow, format } from 'date-fns'
import {
  ArrowLeft,
  ExternalLink,
  GitBranch,
  GitPullRequest,
  XCircle,
  CheckCircle2,
  Circle,
  Loader2,
} from 'lucide-react'
import { agentApi } from '../api/client'
import { Card } from '../components/Card'
import { StatusBadge, getStatusProgress } from '../components/StatusBadge'
import { Button } from '../components/Button'
import type { AgentRunStatus, TaskStatus } from '../types'

const ACTIVE_STATUSES: AgentRunStatus[] = [
  'pending',
  'planning',
  'coding',
  'testing',
  'creating_pr',
]

const pipelineSteps = [
  { key: 'planning', label: 'Plan' },
  { key: 'coding', label: 'Code' },
  { key: 'testing', label: 'Test' },
  { key: 'creating_pr', label: 'PR' },
] as const

function TaskStatusIcon({ status }: { status: TaskStatus }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="h-4 w-4 text-emerald-500" />
    case 'in_progress':
      return <Loader2 className="h-4 w-4 animate-spin text-gitra-500" />
    case 'failed':
      return <XCircle className="h-4 w-4 text-red-500" />
    default:
      return <Circle className="h-4 w-4 text-slate-300" />
  }
}

export function RunDetailPage() {
  const { id } = useParams<{ id: string }>()

  const { data: run, isLoading } = useQuery({
    queryKey: ['agent-run', id],
    queryFn: () => agentApi.getRun(id!),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && ACTIVE_STATUSES.includes(status) ? 3000 : false
    },
  })

  const cancelRun = useMutation({
    mutationFn: () => agentApi.cancelRun(id!),
  })

  if (isLoading || !run) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gitra-600 border-t-transparent" />
      </div>
    )
  }

  const progress = getStatusProgress(run.status)
  const isActive = ACTIVE_STATUSES.includes(run.status)

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm text-slate-400">
                Issue #{run.github_issue_number}
              </span>
              <StatusBadge status={run.status} />
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{run.github_issue_title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {run.llm_model} (NVIDIA API) · Started{' '}
              {run.started_at
                ? formatDistanceToNow(new Date(run.started_at), { addSuffix: true })
                : 'pending'}
            </p>
          </div>
          <div className="flex gap-2">
            {run.github_issue_url && (
              <a href={run.github_issue_url} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                  Issue
                </Button>
              </a>
            )}
            {run.pr_url && (
              <a href={run.pr_url} target="_blank" rel="noopener noreferrer">
                <Button size="sm" icon={<GitPullRequest className="h-3.5 w-3.5" />}>
                  View PR
                </Button>
              </a>
            )}
            {isActive && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => cancelRun.mutate()}
                loading={cancelRun.isPending}
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <Card padding="sm">
        <div className="px-4 py-3">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Progress</span>
            <span className="text-slate-400">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                run.status === 'failed' ? 'bg-red-500' : 'bg-gitra-500'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-4 flex justify-between">
            {pipelineSteps.map((step) => {
              const stepOrder = ['planning', 'coding', 'testing', 'creating_pr', 'completed']
              const currentIdx = stepOrder.indexOf(run.status)
              const stepIdx = stepOrder.indexOf(step.key)
              const isDone = currentIdx > stepIdx || run.status === 'completed'
              const isCurrent = run.status === step.key

              return (
                <div key={step.key} className="flex flex-col items-center gap-1">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                      isDone
                        ? 'bg-gitra-600 text-white'
                        : isCurrent
                          ? 'bg-gitra-100 text-gitra-700 ring-2 ring-gitra-500'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isDone ? '✓' : stepIdx + 1}
                  </div>
                  <span
                    className={`text-xs ${isCurrent ? 'font-medium text-gitra-700' : 'text-slate-400'}`}
                  >
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </Card>

      {run.error_message && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">Error</p>
          <p className="mt-1 text-sm text-red-600">{run.error_message}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Tasks */}
        <Card>
          <h2 className="mb-4 font-semibold text-slate-900">Implementation Tasks</h2>
          {run.tasks.length === 0 ? (
            <p className="text-sm text-slate-500">
              {isActive ? 'Planning in progress...' : 'No tasks generated.'}
            </p>
          ) : (
            <div className="space-y-3">
              {run.tasks.map((task) => (
                <div key={task.id} className="flex gap-3 rounded-lg border border-slate-100 p-3">
                  <TaskStatusIcon status={task.status} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900">{task.title}</p>
                    {task.description && (
                      <p className="mt-0.5 text-xs text-slate-500">{task.description}</p>
                    )}
                    {task.files_affected && task.files_affected.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {task.files_affected.map((f) => (
                          <code
                            key={f}
                            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600"
                          >
                            {f}
                          </code>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Events timeline */}
        <Card>
          <h2 className="mb-4 font-semibold text-slate-900">Activity Timeline</h2>
          {run.events.length === 0 ? (
            <p className="text-sm text-slate-500">Waiting for agent activity...</p>
          ) : (
            <div className="space-y-4">
              {run.events.map((event) => (
                <div key={event.id} className="flex gap-3">
                  <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gitra-400" />
                  <div>
                    <p className="text-sm text-slate-700">{event.message}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {format(new Date(event.created_at), 'HH:mm:ss')} · {event.event_type}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Plan & metadata */}
      {(run.plan || run.branch_name || run.pr_url) && (
        <Card>
          <h2 className="mb-4 font-semibold text-slate-900">Run Details</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            {run.branch_name && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Branch</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-mono text-sm text-slate-900">
                  <GitBranch className="h-3.5 w-3.5 text-slate-400" />
                  {run.branch_name}
                </dd>
              </div>
            )}
            {run.pr_url && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Pull Request</dt>
                <dd className="mt-1">
                  <a
                    href={run.pr_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-gitra-600 hover:underline"
                  >
                    #{run.pr_number}
                  </a>
                </dd>
              </div>
            )}
            {run.plan && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">Plan Summary</dt>
                <dd className="mt-1 text-sm text-slate-700">
                  {(run.plan as { summary?: string }).summary || JSON.stringify(run.plan, null, 2)}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      )}
    </div>
  )
}
