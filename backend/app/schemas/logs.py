from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class LogIngest(BaseModel):
    service_name: str = Field(min_length=1, max_length=100)
    level: str = Field(min_length=1, max_length=20)
    message: str = Field(min_length=1, max_length=50_000)
    metadata_json: Optional[dict[str, Any]] = None
    timestamp: Optional[datetime] = None


class LogOut(BaseModel):
    id: int
    service_name: str
    level: str
    message: str
    metadata_json: Optional[dict[str, Any]]
    timestamp: datetime

    model_config = {"from_attributes": True}

