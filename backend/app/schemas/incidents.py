from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class IncidentOut(BaseModel):
    id: int
    title: str
    description: str
    severity: str
    status: str
    ai_analysis: Optional[str]
    created_at: datetime
    log_entry_id: Optional[int]

    model_config = {"from_attributes": True}


class IncidentUpdateStatus(BaseModel):
    status: str = Field(pattern="^(open|resolved)$")

