$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$env:DOCKER_CONFIG = Join-Path $repoRoot ".docker-config"
New-Item -ItemType Directory -Force $env:DOCKER_CONFIG | Out-Null

Write-Host "Validating docker-compose config..." -ForegroundColor Cyan
docker compose config | Out-Null

Write-Host "Building backend test stage (runs pytest in Docker build)..." -ForegroundColor Cyan
docker build -f docker/backend.Dockerfile --target test -t devguard-ai-backend:test .

Write-Host "Building frontend image (runs next build during Docker build)..." -ForegroundColor Cyan
docker build -f docker/frontend.Dockerfile --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -t devguard-ai-frontend:test .

Write-Host "OK" -ForegroundColor Green
