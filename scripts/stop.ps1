$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$env:DOCKER_CONFIG = Join-Path $repoRoot ".docker-config"
New-Item -ItemType Directory -Force $env:DOCKER_CONFIG | Out-Null

docker compose down --remove-orphans
