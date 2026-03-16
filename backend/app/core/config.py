from __future__ import annotations

from functools import lru_cache
from typing import List, Optional

from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", case_sensitive=False)

    app_name: str = "DevGuard AI API"
    environment: str = Field(default="dev", description="dev|staging|prod")
    api_v1_prefix: str = "/api/v1"

    # Security
    secret_key: str = Field(default="change-me", description="Set in production")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Database
    database_url: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5432/devguard",
        description="Async SQLAlchemy URL",
    )
    sqlalchemy_echo: bool = False

    # CORS
    cors_origins: List[AnyHttpUrl] = []

    # OpenAI
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"

    # Alerting
    slack_webhook_url: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: int = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    alert_email_from: Optional[str] = None
    alert_email_to: Optional[str] = None

    # Monitoring
    enable_metrics: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()

