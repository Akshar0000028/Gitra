import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bot, UserPlus } from 'lucide-react'
import { authApi } from '../api/client'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { useAuth } from '../contexts/AuthContext'

export function SignupPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authApi.register({
        email,
        username,
        password,
        display_name: displayName || undefined,
      })
      login(res.access_token, res.user)
      navigate('/dashboard')
    } catch (err: any) {
      const detail = err.response?.data?.detail
      setError(Array.isArray(detail) ? detail[0]?.msg || 'Registration failed' : detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gitra-600">
            <Bot className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Create account</h1>
          <p className="mt-1 text-sm text-slate-500">Get started with Gitra AI Engineer</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={3}
                pattern="^[a-zA-Z0-9_]+$"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
                placeholder="your-username"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Display name <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
                placeholder="Your Name"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-gitra-500 focus:outline-none focus:ring-1 focus:ring-gitra-500"
                placeholder="At least 6 characters"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <Button type="submit" loading={loading} icon={<UserPlus className="h-4 w-4" />} className="w-full">
              Create Account
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-gitra-600 hover:text-gitra-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
