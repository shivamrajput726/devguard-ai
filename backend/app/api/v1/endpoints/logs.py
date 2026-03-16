from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import AsyncSessionLocal, get_db
from app.models.log_entry import LogEntry
from app.models.user import User
from app.schemas.logs import LogIngest, LogOut
from app.services.incident_detector import analyze_and_raise_if_needed

router = APIRouter()


@router.post("/ingest", status_code=status.HTTP_202_ACCEPTED)
async def ingest_log(
    payload: LogIngest, db: AsyncSession = Depends(get_db), _: User = Depends(get_current_user)
) -> dict:
    # Persist first (fast path), analyze async afterwards.
    log_entry = LogEntry(
        service_name=payload.service_name,
        level=payload.level.upper(),
        message=payload.message,
        metadata_json=payload.metadata_json,
        timestamp=payload.timestamp or datetime.now(timezone.utc),
    )
    db.add(log_entry)
    await db.commit()
    await db.refresh(log_entry)

    async def _bg_task(log_id: int) -> None:
        async with AsyncSessionLocal() as bg_db:
            await analyze_and_raise_if_needed(bg_db, log_id)

    asyncio.create_task(_bg_task(log_entry.id))
    return {"status": "accepted", "log_id": log_entry.id}


@router.get("", response_model=list[LogOut])
async def list_logs(
    limit: int = 100, db: AsyncSession = Depends(get_db), _: User = Depends(get_current_user)
) -> list[LogEntry]:
    limit = max(1, min(limit, 500))
    result = await db.execute(select(LogEntry).order_by(desc(LogEntry.timestamp)).limit(limit))
    return list(result.scalars().all())

