# Gitra — AI Software Engineer Agent

An autonomous AI agent that takes GitHub issues, plans implementation tasks, writes code, runs tests, and creates pull requests automatically — powered by **NVIDIA models** via the **NVIDIA API Catalog**.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│  React UI   │────▶│  FastAPI     │────▶│  Celery Worker  │
│  Dashboard  │     │  REST API    │     │  (LangGraph)    │
└─────────────┘     └──────┬───────┘     └────────┬────────┘
                           │                       │
                    ┌──────▼───────┐        ┌──────▼───────┐
                    │  PostgreSQL  │        │  GitHub API  │
                    └──────────────┘        └──────────────┘
                           │
                    ┌──────▼───────┐     ┌──────────────────┐
                    │    Redis     │     │  NVIDIA API      │
                    └──────────────┘     │  (NVIDIA_API_KEY)│
                                         └──────────────────┘
```

### Agent Pipeline (LangGraph)

1. **Plan** — Analyze the GitHub issue and create a structured implementation plan
2. **Code** — Execute each task, generating production-quality code changes
3. **Test** — Generate and validate tests for the changes
4. **Create PR** — Push to a feature branch and open a pull request

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.12, FastAPI, SQLAlchemy |
| Agent | LangGraph, LangChain |
| LLM | **NVIDIA API Catalog** (`ChatNVIDIA` + `NVIDIA_API_KEY`) |
| Database | PostgreSQL 16 |
| Task Queue | Celery + Redis |
| Frontend | React 19, TypeScript, Tailwind CSS, Vite |
| Infrastructure | Docker Compose |

## NVIDIA Models

Models are accessed via the [NVIDIA API Catalog](https://build.nvidia.com) using your free `NVIDIA_API_KEY`.

| Model ID | Description |
|----------|-------------|
| `nvidia/nemotron-3-nano-30b-a3b` | Default — efficient agentic reasoning |
| `nvidia/nemotron-3-super-120b-a12b` | Highest quality for complex tasks |
| `meta/llama-3.1-8b-instruct` | Fast general-purpose model |

## Quick Start

### Prerequisites

- Docker & Docker Compose
- **NVIDIA API Key** (free) — [build.nvidia.com](https://build.nvidia.com) → Profile → API Keys
- GitHub Personal Access Token (`repo` scope)

### Setup

```bash
cp .env.example .env
```

Edit `.env` and set:

```env
NVIDIA_API_KEY=nvapi-xxxxxxxx   # from build.nvidia.com
GITHUB_TOKEN=ghp_xxxxxxxx       # from github.com/settings/tokens
```

```bash
docker compose up --build
```

Services:
- **Frontend**: http://localhost:5173
- **API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

### Local Development (without Docker)

```bash
# Backend
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt

# Set env vars
set NVIDIA_API_KEY=nvapi-xxx
set GITHUB_TOKEN=ghp-xxx

uvicorn app.main:app --reload

# Worker (separate terminal)
celery -A app.workers.celery_app:celery_app worker --loglevel=info

# Frontend
cd frontend
npm install
npm run dev
```

## Usage

1. Open the dashboard at http://localhost:5173
2. Click **New Agent Run**
3. Enter a GitHub repository (`owner/repo`)
4. Select an open issue
5. Choose an NVIDIA model
6. Click **Launch AI Agent**
7. Monitor progress on the run detail page
8. Review the automatically created pull request

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| GET | `/api/v1/agent/models` | List available NVIDIA models |
| GET | `/api/v1/repositories/github/{owner}/{repo}/issues` | List GitHub issues |
| POST | `/api/v1/agent/runs/from-issue` | Start agent from issue |
| GET | `/api/v1/agent/runs` | List agent runs |
| GET | `/api/v1/agent/runs/{id}` | Get run details |
| POST | `/api/v1/agent/runs/{id}/cancel` | Cancel a run |

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `NVIDIA_API_KEY` | NVIDIA API key (`nvapi-...`) | — |
| `NVIDIA_MODEL` | Model ID from API catalog | `nvidia/nemotron-3-nano-30b-a3b` |
| `NVIDIA_TEMPERATURE` | Sampling temperature | `0.1` |
| `GITHUB_TOKEN` | GitHub PAT | — |

## Project Structure

```
Gitra/
├── backend/
│   ├── app/
│   │   ├── agents/        # LangGraph workflow & orchestrator
│   │   ├── llm/           # ChatNVIDIA factory (NVIDIA_API_KEY)
│   │   ├── api/routes/    # FastAPI route handlers
│   │   └── ...
│   └── requirements.txt
├── frontend/
│   └── src/
├── docker-compose.yml
└── .env.example
```

## License

MIT
