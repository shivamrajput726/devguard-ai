from __future__ import annotations

import asyncio

import pytest

pytestmark = pytest.mark.asyncio


async def _get_auth_headers(client, *, email: str, password: str) -> dict[str, str]:
    reg = await client.post("/api/v1/auth/register", json={"email": email, "password": password})
    assert reg.status_code in (201, 400)  # allow already registered across tests

    token = await client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    assert token.status_code == 200
    access_token = token.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


async def test_auth_flow(client):
    headers = await _get_auth_headers(client, email="test@example.com", password="password123")

    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "test@example.com"


async def test_ingest_error_creates_incident(client):
    headers = await _get_auth_headers(client, email="ingest@example.com", password="password123")

    ingest = await client.post(
        "/api/v1/logs/ingest",
        json={"service_name": "api", "level": "ERROR", "message": "DB connection failed"},
        headers=headers,
    )
    assert ingest.status_code == 202

    # Background task creates incidents asynchronously.
    await asyncio.sleep(0.2)

    incidents = await client.get("/api/v1/incidents", headers=headers)
    assert incidents.status_code == 200
    assert len(incidents.json()) >= 1


async def test_dashboard_overview(client):
    headers = await _get_auth_headers(client, email="dash@example.com", password="password123")

    overview = await client.get("/api/v1/dashboard/overview", headers=headers)
    assert overview.status_code == 200
    payload = overview.json()
    assert "logs_24h" in payload
    assert "open_incidents" in payload
