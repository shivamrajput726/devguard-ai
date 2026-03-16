from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from typing import Any, Optional

from openai import AsyncOpenAI

from app.core.config import get_settings

logger = logging.getLogger(__name__)


@dataclass
class AnalysisResult:
    is_incident: bool
    severity: str
    title: str
    summary: str


class OpenAIAnalyzer:
    def __init__(self) -> None:
        settings = get_settings()
        self._settings = settings
        self._client: Optional[AsyncOpenAI] = None
        if settings.openai_api_key:
            self._client = AsyncOpenAI(api_key=settings.openai_api_key)

    async def analyze(self, *, service_name: str, level: str, message: str, metadata: Optional[dict[str, Any]]) -> AnalysisResult:
        level_upper = (level or "").upper()

        # Cheap heuristic if OpenAI is not configured.
        if self._client is None:
            is_incident = level_upper in {"ERROR", "CRITICAL"}
            severity = "critical" if level_upper == "CRITICAL" else ("warning" if is_incident else "info")
            title = f"{service_name}: {level_upper} log"
            summary = "OpenAI not configured; using heuristic incident detection."
            return AnalysisResult(is_incident=is_incident, severity=severity, title=title, summary=summary)

        prompt = {
            "service_name": service_name,
            "level": level_upper,
            "message": message,
            "metadata": metadata or {},
        }
        system = (
            "You are an SRE assistant. Classify logs into incident vs non-incident. "
            "If incident: choose severity info|warning|critical and propose a short title and summary. "
            "Return STRICT JSON with keys: is_incident (bool), severity (string), title (string), summary (string)."
        )

        try:
            resp = await self._client.chat.completions.create(
                model=self._settings.openai_model,
                temperature=0,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": json.dumps(prompt)},
                ],
            )
            content = (resp.choices[0].message.content or "").strip()
            data = json.loads(content)
            return AnalysisResult(
                is_incident=bool(data.get("is_incident", False)),
                severity=str(data.get("severity", "info")).lower(),
                title=str(data.get("title", f"{service_name}: incident")),
                summary=str(data.get("summary", "")),
            )
        except Exception:
            logger.exception("OpenAI analysis failed; falling back to heuristic")
            is_incident = level_upper in {"ERROR", "CRITICAL"}
            severity = "critical" if level_upper == "CRITICAL" else ("warning" if is_incident else "info")
            title = f"{service_name}: {level_upper} log"
            summary = "OpenAI analysis failed; using heuristic incident detection."
            return AnalysisResult(is_incident=is_incident, severity=severity, title=title, summary=summary)

