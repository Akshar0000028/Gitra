import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import {
  Activity,
  CheckCircle2,
  Clock,
  GitPullRequest,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react'
import { agentApi, healthApi } from '../api/client'
import { Card, StatCard } from '../components/Card'
import { StatusBadge } from '../components/StatusBadge'
import { Button } from '../components/Button'
import type { AgentRunStatus } from '../types'

export function DashboardPage() {
  const { data: runs = [], isLoading } = useQuery({
    queryKey: ['agent-runs'],
    queryFn: () => agentApi.listRuns(),
    refetchInterval: 5000,
  })

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: healthApi.check,
    refetchInterval: 30000,
  })

  const stats = {
    total: runs.length,
    active: runs.filter((r) =>
      ['pending', 'planning', 'coding', 'testing', 'creating_pr'].includes(r.status)
    ).length,
    completed: runs.filter((r) => r.status === 'completed').length,
    failed: runs.filter((r) => r.status === 'failed').length,
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor AI agent runs — plan, code, test, and ship PRs automatically.
          </p>
        </div>
        <Link to="/new-run">
          <Button icon={<GitPullRequest className="h-4 w-4" />}>New Agent Run</Button>
        </Link>
      </div>

      {health && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span
            className={`h-2 w-2 rounded-full ${health.status === 'ok' ? 'bg-emerald-400' : 'bg-amber-400'}`}
          />
          API v{health.version} · Database {health.database}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Runs"
          value={stats.total}
          icon={<Activity className="h-5 w-5" />}
          color="blue"
        />
        <StatCard
          label="Active"
          value={stats.active}
          icon={<Clock className="h-5 w-5" />}
          trend="Running now"
          color="violet"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="green"
        />
        <StatCard
          label="Failed"
          value={stats.failed}
          icon={<AlertTriangle className="h-5 w-5" />}
          color="amber"
        />
      </div>

      <Card padding="sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Recent Agent Runs</h2>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gitra-600 border-t-transparent" />
          </div>
        ) : runs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gitra-50">
              <GitPullRequest className="h-8 w-8 text-gitra-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">No agent runs yet</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Start by selecting a GitHub issue. The AI agent will plan, write code, run tests,
              and create a pull request.
            </p>
            <Link to="/new-run" className="mt-6">
              <Button>Start First Run</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {runs.map((run) => (
              <Link
                key={run.id}
                to={`/runs/${run.id}`}
                className="flex items-center justify-between px-4 py-4 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-slate-400">
                      #{run.github_issue_number}
                    </span>
                    <p className="truncate font-medium text-slate-900">
                      {run.github_issue_title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDistanceToNow(new Date(run.created_at), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusBadge status={run.status as AgentRunStatus} size="sm" />
                  {run.pr_url && (
                    <span className="text-xs font-medium text-gitra-600">PR created</span>
                  )}
                  <ArrowRight className="h-4 w-4 text-slate-300" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
