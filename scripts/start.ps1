$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$env:DOCKER_CONFIG = Join-Path $repoRoot ".docker-config"
New-Item -ItemType Directory -Force $env:DOCKER_CONFIG | Out-Null


# If a developer hasn't created a local .env yet, seed it from .env.example.
$envFile = Join-Path $repoRoot ".env"
$envExample = Join-Path $repoRoot ".env.example"
if (!(Test-Path $envFile) -and (Test-Path $envExample)) {
  Copy-Item $envExample $envFile
  Write-Host "Created .env from .env.example" -ForegroundColor Yellow
}

docker compose up --build -d
docker compose ps

Write-Host ""
Write-Host "DevGuard AI is starting." -ForegroundColor Green
Write-Host "Dashboard : http://localhost:3000"
Write-Host "API Docs  : http://localhost:8000/docs"
Write-Host "Grafana   : http://localhost:3001 (admin/admin by default)"
Write-Host "Prometheus: http://localhost:9090"
