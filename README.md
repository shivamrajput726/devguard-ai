# DevGuard AI

DevGuard AI is an AI-powered DevOps monitoring platform that ingests logs, detects incidents automatically, and presents a modern monitoring dashboard with trends, system metrics, and alerts.

## Quick Start

```bash
docker compose up --build -d

curl -X POST http://localhost:8000/api/v1/auth/register -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}"
curl -X POST http://localhost:8000/api/v1/auth/login -H "Content-Type: application/x-www-form-urlencoded" -d "username=admin@example.com&password=password123"

# Paste the access_token from the login response:
curl -X POST http://localhost:8000/api/v1/logs/ingest -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" -d "{\"service_name\":\"api\",\"level\":\"ERROR\",\"message\":\"DB connection failed\"}"

docker compose logs -f backend
docker compose down
```

URLs:

- Dashboard: `http://localhost:3000`
- API docs: `http://localhost:8000/docs`
- Grafana: `http://localhost:3001` (default `admin/admin`)
- Prometheus: `http://localhost:9090`

## Table of Contents

- Screenshots
- Architecture
- Features
- Tech Stack
- Repository Layout
- Quickstart (Docker Compose)
- First Run (Register, Login, Ingest Logs)
- API Overview
- Configuration
- Local Development
- Kubernetes Deployment
- CI/CD
- Production Notes

## Screenshots (Placeholders)

Generated placeholders live under `docs/screenshots/` (see `scripts/generate-doc-assets.ps1`).

![Dashboard overview](docs/screenshots/dashboard.png)
![System health panel](docs/screenshots/system-health.png)
![Error trends chart](docs/screenshots/error-trends.png)
![Alerts queue panel](docs/screenshots/alerts.png)

<details>
  <summary>More placeholders</summary>

![Recent logs panel](docs/screenshots/logs.png)
![Grafana dashboard](docs/screenshots/grafana.png)
</details>

## Architecture

![Architecture diagram](docs/diagrams/architecture.png)

<details>
  <summary>Mermaid source</summary>

```mermaid
flowchart LR
  Browser["Next.js Dashboard"] -->|"JWT"| API["FastAPI (REST)"]

  subgraph Backend["Backend"]
    API --> DB[("PostgreSQL")]
    API -->|"Background task"| Detector["Incident detector"]
    Detector -->|"AI classification (optional)"| OpenAI["OpenAI API"]
    Detector -->|"Create incident"| DB
    Detector -->|"Slack/SMTP"| Alerts["Alerting"]
    API --> Metrics["/metrics (Prometheus)"]
  end

  subgraph Monitoring["Monitoring"]
    Prom["Prometheus"] --> Graf["Grafana"]
  end

  Metrics --> Prom
```
</details>

### Log Ingestion Flow

```mermaid
sequenceDiagram
  participant Client as Client/Agent
  participant API as FastAPI
  participant DB as PostgreSQL
  participant Detector as Incident Detector
  participant OpenAI as OpenAI API
  participant Alerts as Slack/SMTP

  Client->>API: POST /api/v1/logs/ingest (JWT)
  API->>DB: Insert log_entry
  API-->>Client: 202 Accepted (log_id)

  API->>Detector: Background task (log_id)
  Detector->>DB: Load log_entry
  alt OpenAI enabled
    Detector->>OpenAI: Classify + summarize
  else OpenAI disabled/unavailable
    Detector->>Detector: Heuristic classification
  end
  alt Incident detected
    Detector->>DB: Insert incident
    Detector->>Alerts: Send notification (optional)
  end
```

## Features

- Log ingestion API (`POST /api/v1/logs/ingest`)
- AI log analysis and anomaly detection (OpenAI-backed, heuristic fallback)
- JWT authentication (OAuth2 password flow)
- Dashboard: error trends, incident timeline, recent logs, system metrics, alerts queue
- Incident actions: mark incidents as resolved
- Alerts: Slack webhook and/or SMTP email
- Swagger docs (`/docs`) + OpenAPI schema (`/openapi.json`)
- Monitoring: Prometheus + Grafana provisioning
- DevOps: Docker, Docker Compose, Kubernetes manifests, GitHub Actions CI/CD

## Tech Stack

- Backend: Python, FastAPI, SQLAlchemy (async), PostgreSQL, Alembic, OpenAI API
- Frontend: Next.js (App Router), Tailwind CSS, Recharts
- Monitoring: Prometheus, Grafana
- DevOps: Docker, Docker Compose, Kubernetes, GitHub Actions

## Repository Layout

- `backend/` FastAPI app, DB models, migrations, tests
- `frontend/` Next.js dashboard UI
- `docker/` Dockerfiles and entrypoint scripts
- `monitoring/` Prometheus + Grafana provisioning
- `k8s/` Kubernetes manifests
- `.github/workflows/` CI + CD pipelines
- `docs/` documentation assets (screenshots placeholders)

## Quickstart (Docker Compose)

### Prerequisites

- Docker + Docker Compose v2

Troubleshooting (Windows): if Docker reports access denied reading `%USERPROFILE%\\.docker`, set `DOCKER_CONFIG` to a writable directory (the included `scripts/*.ps1` do this automatically via `.docker-config/`).

### 1) Environment (optional)

- Root overrides: `.env.example` -> `.env`
- Backend local dev: `backend/.env.example` -> `backend/.env`
- Frontend local dev: `frontend/.env.example` -> `frontend/.env`

### 2) Run the stack

```bash
docker compose up --build
```

### Convenience scripts

PowerShell:

- `scripts/start.ps1` (start stack)
- `scripts/stop.ps1` (stop stack)
- `scripts/test.ps1` (build + test in Docker)
- `scripts/generate-doc-assets.ps1` (regenerate placeholder screenshots/diagrams)

Make:

- `make up` / `make down` / `make test` / `make logs`

### 3) Open services

- Frontend: `http://localhost:3000`
- API Swagger: `http://localhost:8000/docs`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3001` (default `admin/admin`)

## First Run (Register, Login, Ingest Logs)

### Register a user

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password123"}'
```

### Login and get a JWT

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@example.com&password=password123"
```

### Ingest a log (triggers incident detection for ERROR/CRITICAL)

```bash
TOKEN="PASTE_ACCESS_TOKEN"

curl -X POST http://localhost:8000/api/v1/logs/ingest \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"service_name":"api","level":"ERROR","message":"DB connection failed","metadata_json":{"host":"api-1"}}'
```

If `OPENAI_API_KEY` is set, DevGuard uses OpenAI to classify incidents. If not set, DevGuard still raises incidents using a safe heuristic for `ERROR/CRITICAL` logs.

## API Overview

Base URL: `http://localhost:8000`

| Area | Method | Path | Auth | Description |
| --- | --- | --- | --- | --- |
| Auth | `POST` | `/api/v1/auth/register` | No | Create user |
| Auth | `POST` | `/api/v1/auth/login` | No | Login (OAuth2 password) |
| Auth | `GET` | `/api/v1/auth/me` | Yes | Current user |
| Logs | `POST` | `/api/v1/logs/ingest` | Yes | Ingest a log entry |
| Logs | `GET` | `/api/v1/logs?limit=...` | Yes | List recent logs |
| Incidents | `GET` | `/api/v1/incidents` | Yes | List incidents |
| Incidents | `PATCH` | `/api/v1/incidents/{id}` | Yes | Update status (`open|resolved`) |
| Dashboard | `GET` | `/api/v1/dashboard/overview` | Yes | KPI stats |
| Dashboard | `GET` | `/api/v1/dashboard/error-trends?hours=...` | Yes | Error trend points |
| Health | `GET` | `/api/v1/healthz` | No | API + DB health |
| Metrics | `GET` | `/metrics` | No | Prometheus metrics |

## Configuration (Environment Variables)

### Backend

- `DATABASE_URL` (required): `postgresql+asyncpg://...`
- `SECRET_KEY` (required in prod)
- `CORS_ORIGINS` (optional): JSON list like `["http://localhost:3000"]`
- `OPENAI_API_KEY` (optional)
- `OPENAI_MODEL` (optional): default `gpt-4o-mini`
- `SLACK_WEBHOOK_URL` (optional)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (optional)
- `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (optional)
- `ENABLE_METRICS` (optional): `true|false`

### Frontend

- `NEXT_PUBLIC_API_BASE_URL` (recommended): default `http://localhost:8000`
- `NEXT_PUBLIC_GRAFANA_URL` (optional): default `http://localhost:3001`
- `NEXT_PUBLIC_PROMETHEUS_URL` (optional): default `http://localhost:9090`

## Local Development (Without Docker)

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16 (or adjust `DATABASE_URL`)

### Backend

```bash
cd backend
python -m venv .venv
. .venv/bin/activate  # Windows PowerShell: .\\.venv\\Scripts\\Activate.ps1
pip install -r requirements-dev.txt
alembic -c alembic.ini upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Note: on Windows PowerShell systems that block `.ps1` scripts, use `npm.cmd` instead of `npm` (or adjust the PowerShell execution policy).

### Tests

Backend:

```bash
cd backend
pytest -q
```

Frontend:

```bash
cd frontend
npm run build
```

## Kubernetes Deployment

1) Build/push images (or use `.github/workflows/cd.yml` to push to GHCR).
2) Update image references in:
   - `k8s/backend.yaml` (`devguard-ai-backend:latest`)
   - `k8s/frontend.yaml` (`devguard-ai-frontend:latest`)
3) Apply:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/ingress.yaml
```

Ingress host defaults to `devguard.local`. Update `k8s/ingress.yaml` to match your cluster and ingress controller.

## CI/CD

- CI: `.github/workflows/ci.yml` runs backend tests, frontend build, and docker builds.
- CD: `.github/workflows/cd.yml` builds and pushes images to GHCR on `main` (or via `workflow_dispatch`).

## Production Notes

- Set a strong `SECRET_KEY` and store secrets in a secret manager (Kubernetes Secrets are a baseline).
- Put the API behind HTTPS and configure CORS (`CORS_ORIGINS`) appropriately.
- Use a managed PostgreSQL in production and configure backups/retention.
- Consider rate-limiting and log sampling for high-volume ingestion.
