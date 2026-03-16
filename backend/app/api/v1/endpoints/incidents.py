from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.incident import Incident
from app.models.user import User
from app.schemas.incidents import IncidentOut, IncidentUpdateStatus

router = APIRouter()


@router.get("", response_model=list[IncidentOut])
async def list_incidents(db: AsyncSession = Depends(get_db), _: User = Depends(get_current_user)) -> list[Incident]:
    result = await db.execute(select(Incident).order_by(desc(Incident.created_at)).limit(200))
    return list(result.scalars().all())


@router.patch("/{incident_id}", response_model=IncidentOut)
async def update_incident_status(
    incident_id: int,
    payload: IncidentUpdateStatus,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Incident:
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    incident = result.scalar_one_or_none()
    if incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")

    incident.status = payload.status
    await db.commit()
    await db.refresh(incident)
    return incident

