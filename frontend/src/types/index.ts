export type AgentRunStatus =
  | 'pending'
  | 'planning'
  | 'coding'
  | 'testing'
  | 'creating_pr'
  | 'completed'
  | 'failed'
  | 'cancelled'

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped'

export interface Repository {
  id: string
  owner: string
  name: string
  full_name: string
  default_branch: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface GitHubIssue {
  number: number
  title: string
  body: string | null
  state: string
  html_url: string
  labels: string[]
  assignees: string[]
  created_at: string
  updated_at: string
}

export interface AgentTask {
  id: string
  order: number
  title: string
  description: string | null
  status: TaskStatus
  files_affected: string[] | null
  result: string | null
  created_at: string
  updated_at: string
}

export interface AgentEvent {
  id: string
  event_type: string
  message: string
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface AgentRun {
  id: string
  repository_id: string
  github_issue_number: number
  github_issue_title: string
  github_issue_body: string | null
  github_issue_url: string | null
  status: AgentRunStatus
  plan: Record<string, unknown> | null
  branch_name: string | null
  pr_number: number | null
  pr_url: string | null
  error_message: string | null
  llm_provider: string
  llm_model: string
  total_tokens: number
  started_at: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  tasks: AgentTask[]
  events: AgentEvent[]
}

export interface AgentRunSummary {
  id: string
  repository_id: string
  github_issue_number: number
  github_issue_title: string
  status: AgentRunStatus
  pr_url: string | null
  created_at: string
  updated_at: string
}

export interface CreateRunFromIssuePayload {
  owner: string
  repo: string
  issue_number: number
  llm_model?: string
}

export interface LLMModel {
  id: string
  label: string
  description: string
  recommended: boolean
}

export interface HealthResponse {
  status: string
  version: string
  database: string
}

export interface User {
  id: string
  email: string
  username: string
  display_name: string | null
  bio: string | null
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

export interface LoginPayload {
  username: string
  password: string
}

export interface RegisterPayload {
  email: string
  username: string
  password: string
  display_name?: string
}
