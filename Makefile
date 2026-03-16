.PHONY: up down ps logs build test assets

up:
	docker compose up --build -d

down:
	docker compose down --remove-orphans

ps:
	docker compose ps

logs:
	docker compose logs -f --tail=200

build:
	docker compose build

test:
	docker build -f docker/backend.Dockerfile --target test -t devguard-ai-backend:test .
	docker build -f docker/frontend.Dockerfile --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -t devguard-ai-frontend:test .

assets:
	powershell -ExecutionPolicy Bypass -File scripts/generate-doc-assets.ps1

