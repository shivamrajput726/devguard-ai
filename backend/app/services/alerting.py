from __future__ import annotations

import json
import logging
import smtplib
from email.message import EmailMessage
from typing import Optional

import httpx

from app.core.config import get_settings
from app.models.incident import Incident

logger = logging.getLogger(__name__)


async def send_slack_alert(incident: Incident) -> None:
    settings = get_settings()
    if not settings.slack_webhook_url:
        return

    payload = {
        "text": f":rotating_light: DevGuard AI incident: {incident.title} (severity={incident.severity})",
        "blocks": [
            {"type": "section", "text": {"type": "mrkdwn", "text": f"*{incident.title}*\n{incident.description}"}},
            {"type": "context", "elements": [{"type": "mrkdwn", "text": f"severity: `{incident.severity}` status: `{incident.status}`"}]},
        ],
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            await client.post(settings.slack_webhook_url, json=payload)
    except Exception:
        logger.exception("Failed to send Slack alert")


def _send_email_smtp(subject: str, body: str, *, host: str, port: int, user: Optional[str], password: Optional[str], sender: str, recipient: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = recipient
    msg.set_content(body)

    with smtplib.SMTP(host, port, timeout=10) as server:
        server.starttls()
        if user and password:
            server.login(user, password)
        server.send_message(msg)


async def send_email_alert(incident: Incident) -> None:
    settings = get_settings()
    if not (settings.smtp_host and settings.alert_email_from and settings.alert_email_to):
        return

    subject = f"DevGuard AI incident: {incident.title} [{incident.severity}]"
    body = json.dumps(
        {
            "id": incident.id,
            "title": incident.title,
            "severity": incident.severity,
            "status": incident.status,
            "description": incident.description,
            "ai_analysis": incident.ai_analysis,
        },
        indent=2,
    )

    try:
        # Use a thread to avoid blocking the event loop on SMTP I/O.
        import anyio

        await anyio.to_thread.run_sync(
            _send_email_smtp,
            subject,
            body,
            host=settings.smtp_host,
            port=settings.smtp_port,
            user=settings.smtp_user,
            password=settings.smtp_password,
            sender=settings.alert_email_from,
            recipient=settings.alert_email_to,
        )
    except Exception:
        logger.exception("Failed to send email alert")

