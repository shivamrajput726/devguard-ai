from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class OverviewStats(BaseModel):
    uptime_seconds: int
    active_services_24h: int
    logs_24h: int
    error_logs_24h: int
    open_incidents: int
    error_rate_24h: float


class TrendPoint(BaseModel):
    ts: datetime
    error_count: int

