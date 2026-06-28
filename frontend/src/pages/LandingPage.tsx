import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Code2,
  GitPullRequest,
  TestTube,
  Workflow,
  Brain,
  Shield,
  Zap,
} from 'lucide-react'
import { Button } from '../components/Button'

const features = [
  {
    icon: Brain,
    title: 'AI-Powered Planning',
    description: 'Analyzes GitHub issues and creates a structured implementation plan with task breakdown and complexity estimation.',
  },
  {
    icon: Code2,
    title: 'Autonomous Coding',
    description: 'Writes production-quality code for each task, handling file creation and modification across your codebase.',
  },
  {
    icon: TestTube,
    title: 'Test Generation',
    description: 'Generates comprehensive test files and validates them to ensure your changes work correctly.',
  },
  {
    icon: GitPullRequest,
    title: 'Auto PR Creation',
    description: 'Creates branches, commits changes, and opens pull requests with detailed descriptions — fully automated.',
  },
  {
    icon: Workflow,
    title: 'LangGraph Pipeline',
    description: 'Built on LangGraph state machine with 4 stages: Plan → Code → Test → PR. Conditional edges allow multi-task handling.',
  },
  {
    icon: Shield,
    title: 'NVIDIA-Powered',
    description: 'Leverages NVIDIA Nemotron and Llama models via the NVIDIA API Catalog for state-of-the-art reasoning.',
  },
]

const steps = [
  { num: 1, title: 'Select Issue', desc: 'Pick an open GitHub issue from any repository' },
  { num: 2, title: 'Choose Model', desc: 'Select your preferred NVIDIA LLM model' },
  { num: 3, title: 'Launch Agent', desc: 'Click launch and watch the AI work through the pipeline' },
  { num: 4, title: 'Review PR', desc: 'Review and merge the automatically created pull request' },
]

export function LandingPage() {
  return (
    <div className="-mx-4 -mt-8 sm:-mx-6 lg:-mx-8">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-gitra-950 to-slate-900">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gitra-400/30 bg-gitra-400/10 px-4 py-1.5 text-sm text-gitra-300">
              <Zap className="h-3.5 w-3.5" />
              Powered by NVIDIA AI
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              AI Software Engineer{' '}
              <span className="bg-gradient-to-r from-gitra-400 to-blue-300 bg-clip-text text-transparent">
                for GitHub
              </span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-300">
              Gitra is an autonomous AI agent that takes GitHub issues, plans implementation tasks,
              writes production code, runs tests, and creates pull requests — all without human intervention.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link to="/signup">
                <Button size="lg" icon={<Bot className="h-5 w-5" />}>
                  Get Started Free
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>

          {/* Agent Pipeline visual */}
          <div className="mx-auto mt-20 max-w-4xl">
            <div className="grid grid-cols-4 gap-3 rounded-2xl border border-gitra-700/30 bg-gitra-900/50 p-4 backdrop-blur sm:gap-4 sm:p-6">
              {[
                { label: 'Plan', emoji: '🧠', color: 'bg-blue-500/20 text-blue-300' },
                { label: 'Code', emoji: '✍️', color: 'bg-violet-500/20 text-violet-300' },
                { label: 'Test', emoji: '✅', color: 'bg-amber-500/20 text-amber-300' },
                { label: 'PR', emoji: '🚀', color: 'bg-emerald-500/20 text-emerald-300' },
              ].map((step, i) => (
                <div key={step.label} className="flex flex-col items-center gap-2 text-center">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${step.color} text-2xl`}>
                    {step.emoji}
                  </div>
                  <span className="text-sm font-medium text-white">{step.label}</span>
                  {i < 3 && (
                    <ArrowRight className="hidden h-5 w-5 text-gitra-500 sm:block" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">How It Works</h2>
            <p className="mt-4 text-lg text-slate-500">
              4 simple steps from issue to pull request
            </p>
          </div>
          <div className="mx-auto mt-16 grid max-w-5xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div key={step.num} className="relative text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gitra-600 text-lg font-bold text-white">
                  {step.num}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-slate-50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Everything You Need</h2>
            <p className="mt-4 text-lg text-slate-500">
              Built with modern AI and engineering best practices
            </p>
          </div>
          <div className="mx-auto mt-16 grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gitra-50 text-gitra-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Tech stack */}
      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Built With</h2>
            <p className="mt-4 text-lg text-slate-500">Modern stack for modern AI engineering</p>
          </div>
          <div className="mx-auto mt-12 flex max-w-4xl flex-wrap justify-center gap-4">
            {[
              'Python 3.12', 'FastAPI', 'LangGraph', 'LangChain',
              'NVIDIA AI', 'React 19', 'TypeScript', 'Tailwind CSS',
              'PostgreSQL', 'Redis', 'Celery', 'Docker',
            ].map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-600"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-r from-gitra-600 to-gitra-800 py-20">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Ready to automate your development?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gitra-200">
            Start shipping pull requests automatically. No credit card required.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link to="/signup">
              <Button size="lg" icon={<Bot className="h-5 w-5" />}>
                Get Started Free
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-slate-400 sm:px-6 lg:px-8">
          Gitra AI Software Engineer &mdash; Built with NVIDIA AI
        </div>
      </footer>
    </div>
  )
}
