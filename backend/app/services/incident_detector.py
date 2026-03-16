from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.incident import Incident
from app.models.log_entry import LogEntry
from app.services.alerting import send_email_alert, send_slack_alert
from app.services.openai_analyzer import OpenAIAnalyzer

logger = logging.getLogger(__name__)

analyzer = OpenAIAnalyzer()


async def analyze_and_raise_if_needed(db: AsyncSession, log_id: int) -> None:
    result = await db.execute(select(LogEntry).where(LogEntry.id == log_id))
    log_entry = result.scalar_one_or_none()
    if log_entry is None:
        return

    level = (log_entry.level or "").upper()
    if level in {"DEBUG", "INFO"}:
        return

    analysis = await analyzer.analyze(
        service_name=log_entry.service_name,
        level=level,
        message=log_entry.message,
        metadata=log_entry.metadata_json,
    )
    if not analysis.is_incident:
        return

    incident = Incident(
        title=analysis.title[:200],
        description=log_entry.message,
        severity=analysis.severity,
        status="open",
        ai_analysis=analysis.summary,
        log_entry_id=log_entry.id,
    )
    db.add(incident)
    await db.commit()
    await db.refresh(incident)

    try:
        await send_slack_alert(incident)
        await send_email_alert(incident)
    except Exception:
        logger.exception("Alerting failed")
