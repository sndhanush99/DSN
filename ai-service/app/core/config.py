from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import (
    Field,
    HttpUrl,
    SecretStr,
    field_validator,
    model_validator,
)
from pydantic_settings import BaseSettings, SettingsConfigDict

SERVICE_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Centralized and validated AI service configuration."""

    model_config = SettingsConfigDict(
        env_file=SERVICE_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="forbid",
        hide_input_in_errors=True,
    )

    # Application
    app_name: str = "DSN AI Service"
    app_version: str = "0.1.0"
    app_env: Literal["development", "test", "production"] = "development"
    app_host: str = "127.0.0.1"
    app_port: int = Field(default=8000, ge=1, le=65535)

    # Gemini
    gemini_api_key: SecretStr | None = None
    semantic_mode: Literal['local', 'disabled', 'approved_preview'] = 'local'
    quota_token: SecretStr | None = None
    gemini_generation_model: str = "gemini-3.5-flash-lite"
    gemini_embedding_model: str = "gemini-embedding-2"
    gemini_embedding_dimensions: int = Field(
        default=768,
        ge=768,
        le=768,
    )

    gemini_temperature: float = Field(
        default=0.2,
        ge=0.0,
        le=2.0,
    )

    gemini_max_output_tokens: int = Field(
        default=512,
        ge=1,
        le=4096,
    )

    gemini_timeout_seconds: int = Field(
        default=30,
        ge=1,
        le=120,
    )

    # Supabase
    supabase_url: HttpUrl
    supabase_publishable_key: SecretStr

    # Express-to-FastAPI authentication. Blank is allowed only for local development.
    ai_proxy_token: SecretStr | None = None

    @field_validator("ai_proxy_token", mode="before")
    @classmethod
    def validate_proxy_token(cls, value):
        if value is None or value == "":
            return None
        token = value.get_secret_value() if isinstance(value, SecretStr) else value
        if not isinstance(token, str) or not (
            32 <= len(token) <= 128
            and token.isascii()
            and all(c.isalnum() or c in "_-" for c in token)
        ):
            raise ValueError("Invalid AI proxy token.")
        return SecretStr(token)

    # Retrieval
    rag_top_k: int = Field(default=5, ge=1, le=20)

    rag_max_question_length: int = Field(
        default=500,
        ge=1,
        le=2000,
    )

    # Logging
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"

    @field_validator("quota_token", mode="before")
    @classmethod
    def validate_quota_token(cls, value):
        if value is None or value == "":
            return None
        token = value.get_secret_value() if isinstance(value, SecretStr) else value
        if not isinstance(token, str) or len(token) != 64 or any(c not in "0123456789abcdef" for c in token):
            raise ValueError("Invalid quota token.")
        return SecretStr(token)

    @model_validator(mode="after")
    def require_gemini_when_enabled(self):
        if self.gemini_api_key is None and self.semantic_mode != "disabled":
            raise ValueError("Gemini credential required when semantic retrieval is enabled.")
        return self

    @field_validator("gemini_api_key", mode="before")
    @classmethod
    def blank_gemini_key(cls, value):
        return None if value == "" else value

    @field_validator(
        "gemini_api_key",
        "supabase_publishable_key",
    )
    @classmethod
    def validate_secret(cls, value: SecretStr | None) -> SecretStr | None:
        if value is None:
            return None
        secret = value.get_secret_value().strip()

        if not secret:
            raise ValueError("Credential must not be empty.")

        if secret.startswith("your_"):
            raise ValueError("Placeholder credential is not allowed.")

        return SecretStr(secret)

    @field_validator("supabase_url")
    @classmethod
    def validate_supabase_url(cls, value: HttpUrl) -> HttpUrl:
        if value.scheme != "https":
            raise ValueError("Supabase URL must use HTTPS.")

        if value.username or value.password:
            raise ValueError("URL must not contain credentials.")

        if value.host == "your-project-ref.supabase.co":
            raise ValueError("Placeholder Supabase URL is not allowed.")

        return value

    @field_validator("supabase_publishable_key")
    @classmethod
    def validate_publishable_key(cls, value: SecretStr) -> SecretStr:
        if not value.get_secret_value().startswith("sb_publishable_"):
            raise ValueError("A Supabase publishable key is required.")

        return value


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Load and cache application settings on first use."""
    return Settings()
