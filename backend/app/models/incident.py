from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Incident(Base):
    __tablename__ = "incidents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(20), nullable=False)  # info|warning|critical
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="open")  # open|resolved
    ai_analysis: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    log_entry_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("log_entries.id"), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

