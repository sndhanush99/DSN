import pytest

from app.core.config import Settings


@pytest.fixture
def settings() -> Settings:
    return Settings(
        _env_file=None,
        app_name="DSN AI Service",
        app_version="0.1.0",
        app_env="test",
        gemini_api_key="test-gemini-key",
        supabase_url="https://test-project.supabase.co",
        supabase_publishable_key="sb_publishable_test",
    )
