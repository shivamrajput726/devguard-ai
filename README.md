# DevGuard AI

DevGuard AI is an AI-powered DevOps monitoring platform that ingests logs, analyzes them for incidents/anomalies, and surfaces trends + alerts in a dashboard.

## What You Get

- **Log ingestion API**: `POST /api/v1/logs/ingest`
- **AI analysis**: OpenAI-backed classification (with a safe heuristic fallback)
- **Incidents**: Stored in PostgreSQL and exposed via API
- **Dashboard**: Next.js + Tailwind + Recharts for trends, health, and alerts
- **Alerts**: Slack webhook and/or SMTP email
- **Auth**: JWT (OAuth2 password flow) for API access
- **Docs**: Swagger UI at `/docs`
- **Monitoring**: Prometheus scrape + Grafana dashboard provisioning
- **DevOps**: Docker, Docker Compose, Kubernetes manifests, GitHub Actions CI/CD

## Folder Structure

- `backend/` FastAPI + PostgreSQL + OpenAI analysis
- `frontend/` Next.js dashboard
- `docker/` Dockerfiles and entrypoint scripts
- `k8s/` Kubernetes manifests (base deployment)
- `monitoring/` Prometheus + Grafana provisioning
- `.github/workflows/` CI + CD pipelines

## Quickstart (Docker Compose)

### 1) Configure environment (optional)

- Root: `.env.example` -> `.env` (optional, used for docker-compose overrides)
- Backend: `backend/.env.example` -> `backend/.env` (optional for local dev)
- Frontend: `frontend/.env.example` -> `frontend/.env` (optional for local dev)

### 2) Run the stack

```bash
docker compose up --build
```

### 3) Open services

- Frontend: `http://localhost:3000`
- API docs (Swagger): `http://localhost:8000/docs`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3001` (default `admin/admin`)

## First Use (Register, Login, Ingest Logs)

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

### Ingest a log

```bash
TOKEN="PASTE_ACCESS_TOKEN"

curl -X POST http://localhost:8000/api/v1/logs/ingest \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"service_name":"api","level":"ERROR","message":"DB connection failed","metadata_json":{"host":"api-1"}}'
```

If `OPENAI_API_KEY` is set, DevGuard will use OpenAI for analysis. If not set, it will still raise incidents using a safe heuristic for `ERROR/CRITICAL` logs.

## Environment Variables

### Backend

- `DATABASE_URL` (required): `postgresql+asyncpg://...`
- `SECRET_KEY` (required in prod)
- `CORS_ORIGINS` (optional): JSON list like `["http://localhost:3000"]`
- `OPENAI_API_KEY` (optional)
- `OPENAI_MODEL` (optional): default `gpt-4o-mini`
- `SLACK_WEBHOOK_URL` (optional)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (optional)
- `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO` (optional)

### Frontend

- `NEXT_PUBLIC_API_BASE_URL` (recommended): default `http://localhost:8000`

## Local Development (Without Docker)

### Backend

```bash
cd backend
python -m venv .venv
. .venv/bin/activate  # Windows PowerShell: .\\.venv\\Scripts\\Activate.ps1
pip install -r requirements-dev.txt

# Run migrations
alembic -c alembic.ini upgrade head

# Start API
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Kubernetes Deployment

1) Build and push images (or use the included GitHub Actions `cd.yml` workflow).
2) Update image references in:
   - `k8s/backend.yaml` (`devguard-ai-backend:latest`)
   - `k8s/frontend.yaml` (`devguard-ai-frontend:latest`)
3) Apply manifests:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/ingress.yaml
```

By default, the Ingress expects `devguard.local`. Point it to your ingress controller (or change the host).

## CI/CD

- CI: `.github/workflows/ci.yml` runs backend tests, frontend build, and docker image builds.
- CD: `.github/workflows/cd.yml` builds and pushes images to GHCR on `main` (or manually via `workflow_dispatch`).

