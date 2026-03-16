from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.incident import Incident
from app.models.log_entry import LogEntry
from app.models.user import User
from app.schemas.dashboard import OverviewStats, TrendPoint
from app.services.uptime import uptime_seconds

router = APIRouter()


@router.get("/overview", response_model=OverviewStats)
async def overview(db: AsyncSession = Depends(get_db), _: User = Depends(get_current_user)) -> OverviewStats:
    since = datetime.now(timezone.utc) - timedelta(hours=24)

    logs_24h = await db.scalar(select(func.count()).select_from(LogEntry).where(LogEntry.timestamp >= since))
    error_logs_24h = await db.scalar(
        select(func.count())
        .select_from(LogEntry)
        .where(LogEntry.timestamp >= since)
        .where(LogEntry.level.in_(["ERROR", "CRITICAL"]))
    )
    open_incidents = await db.scalar(select(func.count()).select_from(Incident).where(Incident.status == "open"))
    active_services = await db.scalar(
        select(func.count(func.distinct(LogEntry.service_name))).select_from(LogEntry).where(LogEntry.timestamp >= since)
    )

    logs_24h = int(logs_24h or 0)
    error_logs_24h = int(error_logs_24h or 0)
    open_incidents = int(open_incidents or 0)
    active_services = int(active_services or 0)
    error_rate = (error_logs_24h / logs_24h) if logs_24h else 0.0

    return OverviewStats(
        uptime_seconds=uptime_seconds(),
        active_services_24h=active_services,
        logs_24h=logs_24h,
        error_logs_24h=error_logs_24h,
        open_incidents=open_incidents,
        error_rate_24h=round(error_rate, 6),
    )


@router.get("/error-trends", response_model=list[TrendPoint])
async def error_trends(
    hours: int = 24, db: AsyncSession = Depends(get_db), _: User = Depends(get_current_user)
) -> list[TrendPoint]:
    hours = max(1, min(hours, 168))
    since = datetime.now(timezone.utc) - timedelta(hours=hours)

    # Bucket by hour using date_trunc (PostgreSQL). For SQLite/tests, fallback to raw timestamps.
    bucket = func.date_trunc("hour", LogEntry.timestamp)
    stmt = (
        select(bucket.label("ts"), func.count().label("error_count"))
        .select_from(LogEntry)
        .where(LogEntry.timestamp >= since)
        .where(LogEntry.level.in_(["ERROR", "CRITICAL"]))
        .group_by(bucket)
        .order_by(bucket)
    )

    rows = (await db.execute(stmt)).all()
    points: list[TrendPoint] = []
    for ts, error_count in rows:
        points.append(TrendPoint(ts=ts, error_count=int(error_count or 0)))
    return points

