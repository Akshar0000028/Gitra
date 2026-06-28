import axios from 'axios'
import type {
  AgentRun,
  AgentRunSummary,
  AuthResponse,
  CreateRunFromIssuePayload,
  GitHubIssue,
  HealthResponse,
  LLMModel,
  LoginPayload,
  RegisterPayload,
  Repository,
  User,
} from '../types'

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gitra_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('gitra_token')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export const authApi = {
  register: (payload: RegisterPayload) =>
    api.post<AuthResponse>('/auth/register', payload).then((r) => r.data),
  login: (payload: LoginPayload) =>
    api.post<AuthResponse>('/auth/login', payload).then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
}

export const healthApi = {
  check: () => api.get<HealthResponse>('/health').then((r) => r.data),
}

export const repositoriesApi = {
  list: () => api.get<Repository[]>('/repositories').then((r) => r.data),
  register: (owner: string, name: string) =>
    api.post<Repository>('/repositories', { owner, name }).then((r) => r.data),
  getIssues: (owner: string, repo: string, state = 'open') =>
    api
      .get<GitHubIssue[]>(`/repositories/github/${owner}/${repo}/issues`, {
        params: { state },
      })
      .then((r) => r.data),
}

export const agentApi = {
  listModels: () => api.get<LLMModel[]>('/agent/models').then((r) => r.data),
  listRuns: (limit = 50, offset = 0) =>
    api
      .get<AgentRunSummary[]>('/agent/runs', { params: { limit, offset } })
      .then((r) => r.data),
  getRun: (id: string) => api.get<AgentRun>(`/agent/runs/${id}`).then((r) => r.data),
  createFromIssue: (payload: CreateRunFromIssuePayload) =>
    api.post<AgentRun>('/agent/runs/from-issue', payload).then((r) => r.data),
  cancelRun: (id: string) =>
    api.post<AgentRun>(`/agent/runs/${id}/cancel`).then((r) => r.data),
}

export default api
