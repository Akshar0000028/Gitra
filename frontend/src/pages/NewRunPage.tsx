import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Search, Rocket, Github } from 'lucide-react'
import { agentApi, repositoriesApi } from '../api/client'
import { Card } from '../components/Card'
import { Button } from '../components/Button'

export function NewRunPage() {
  const navigate = useNavigate()
  const [owner, setOwner] = useState('')
  const [repo, setRepo] = useState('')
  const [selectedIssue, setSelectedIssue] = useState<number | null>(null)
  const [llmModel, setLlmModel] = useState('nvidia/nemotron-3-nano-30b-a3b')
  const [searchTriggered, setSearchTriggered] = useState(false)

  const { data: models = [] } = useQuery({
    queryKey: ['llm-models'],
    queryFn: agentApi.listModels,
  })

  const { data: issues = [], isLoading: issuesLoading } = useQuery({
    queryKey: ['issues', owner, repo],
    queryFn: () => repositoriesApi.getIssues(owner, repo),
    enabled: searchTriggered && !!owner && !!repo,
  })

  const createRun = useMutation({
    mutationFn: agentApi.createFromIssue,
    onSuccess: (run) => navigate(`/runs/${run.id}`),
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchTriggered(true)
    setSelectedIssue(null)
  }

  const handleLaunch = () => {
    if (!selectedIssue) return
    createRun.mutate({
      owner,
      repo,
      issue_number: selectedIssue,
      llm_model: llmModel,
    })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">New Agent Run</h1>
        <p className="mt-1 text-sm text-slate-500">
          Select a GitHub issue and launch the AI software engineer agent.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Github className="h-4 w-4" />
            Repository
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">Owner</label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="octocat"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Repository
              </label>
              <input
                type="text"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="hello-world"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
              />
            </div>
          </div>
          <Button type="submit" variant="secondary" icon={<Search className="h-4 w-4" />}>
            Fetch Open Issues
          </Button>
        </form>
      </Card>

      {searchTriggered && (
        <Card>
          <h2 className="mb-4 font-semibold text-slate-900">Select Issue</h2>
          {issuesLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-gitra-600 border-t-transparent" />
            </div>
          ) : issues.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No open issues found.</p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {issues.map((issue) => (
                <button
                  key={issue.number}
                  onClick={() => setSelectedIssue(issue.number)}
                  className={`w-full rounded-lg border p-4 text-left transition-colors ${
                    selectedIssue === issue.number
                      ? 'border-gitra-500 bg-gitra-50 ring-1 ring-gitra-500'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs text-slate-400">
                      #{issue.number}
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">{issue.title}</p>
                      {issue.body && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{issue.body}</p>
                      )}
                      {issue.labels.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {issue.labels.map((label) => (
                            <span
                              key={label}
                              className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {selectedIssue && (
        <Card>
          <h2 className="mb-4 font-semibold text-slate-900">Agent Configuration</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                NVIDIA Model
              </label>
              <select
                value={llmModel}
                onChange={(e) => setLlmModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                    {m.recommended ? ' (recommended)' : ''}
                  </option>
                ))}
              </select>
              {models.find((m) => m.id === llmModel) && (
                <p className="mt-1.5 text-xs text-slate-400">
                  {models.find((m) => m.id === llmModel)?.description}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-xs text-blue-700">
                Powered by NVIDIA API Catalog — set <code className="font-mono">NVIDIA_API_KEY</code> in
                your .env (free at build.nvidia.com).
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <h3 className="text-sm font-medium text-slate-700">Agent Pipeline</h3>
              <ol className="mt-2 space-y-1 text-xs text-slate-500">
                <li>1. Analyze GitHub issue and create implementation plan</li>
                <li>2. Write production-quality code for each task</li>
                <li>3. Generate and validate tests</li>
                <li>4. Create branch, commit changes, and open pull request</li>
              </ol>
            </div>

            <Button
              onClick={handleLaunch}
              loading={createRun.isPending}
              icon={<Rocket className="h-4 w-4" />}
              size="lg"
              className="w-full"
            >
              Launch AI Agent
            </Button>

            {createRun.isError && (
              <p className="text-sm text-red-600">
                Failed to start agent: {(createRun.error as Error).message}
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
