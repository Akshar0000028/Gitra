import { Link, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { Bot, LayoutDashboard, PlusCircle, LogOut, User, Github } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from './Button'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/new-run', label: 'New Run', icon: PlusCircle },
]

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const { user, logout } = useAuth()
  const isLanding = location.pathname === '/'

  return (
    <div className="min-h-screen bg-slate-50">
      {!isLanding && (
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-8">
              <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gitra-600 text-white">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-lg font-bold text-slate-900">Gitra</span>
                  <span className="ml-1.5 text-xs font-medium text-slate-400">AI Engineer</span>
                </div>
              </Link>

              {user && (
                <nav className="hidden items-center gap-1 md:flex">
                  {navItems.map(({ to, label, icon: Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className={clsx(
                        'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        location.pathname === to
                          ? 'bg-gitra-50 text-gitra-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </Link>
                  ))}
                </nav>
              )}
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline">{user.display_name || user.username}</span>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={logout} icon={<LogOut className="h-4 w-4" />}>
                    <span className="hidden sm:inline">Sign Out</span>
                  </Button>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link to="/login">
                    <Button variant="ghost" size="sm">Sign In</Button>
                  </Link>
                  <Link to="/signup">
                    <Button size="sm">Get Started</Button>
                  </Link>
                </div>
              )}
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <Github className="h-4 w-4" />
                <span className="hidden sm:inline">GitHub</span>
              </a>
            </div>
          </div>
        </header>
      )}

      <main className={clsx(isLanding ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8')}>
        {children}
      </main>
    </div>
  )
}
