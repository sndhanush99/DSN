import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_valid_configuration(settings):
    assert settings.app_name == "DSN AI Service"
    assert settings.app_env == "test"
    assert settings.app_port == 8000
    assert settings.gemini_embedding_dimensions == 768


def test_model_configuration(settings):
    assert settings.gemini_generation_model == "gemini-3.5-flash-lite"
    assert settings.gemini_embedding_model == "gemini-embedding-2"


def test_secret_masking(settings):
    assert str(settings.gemini_api_key) == "**********"
    assert str(settings.supabase_publishable_key) == "**********"


def test_secret_representation(settings):
    representation = repr(settings)
    assert "test-gemini-key" not in representation
    assert "sb_publishable_test" not in representation


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("gemini_api_key", ""),
        ("gemini_api_key", "   "),
        ("gemini_api_key", "your_api_key"),
        ("supabase_publishable_key", ""),
        ("supabase_publishable_key", "sb_secret_test"),
        ("supabase_publishable_key", "your_publishable_key"),
        ("supabase_url", "http://test-project.supabase.co"),
        ("supabase_url", "https://your-project-ref.supabase.co"),
        ("supabase_url", "https://user:password@test.supabase.co"),
        ("gemini_embedding_dimensions", 3072),
        ("gemini_embedding_dimensions", 0),
        ("gemini_temperature", -1),
        ("gemini_temperature", 3),
        ("gemini_max_output_tokens", 0),
        ("gemini_max_output_tokens", 5000),
        ("gemini_timeout_seconds", 0),
        ("gemini_timeout_seconds", 121),
        ("rag_top_k", 0),
        ("rag_top_k", 21),
        ("rag_max_question_length", 0),
        ("rag_max_question_length", 2001),
        ("app_port", 0),
        ("app_port", 65536),
        ("app_env", "invalid"),
        ("log_level", "INVALID"),
    ],
)
def test_invalid_configuration(settings, field, value):
    data = settings.model_dump()
    data[field] = value

    with pytest.raises(ValidationError):
        Settings(_env_file=None, **data)


def test_embedding_dimension_string(settings):
    data = settings.model_dump()
    data["gemini_embedding_dimensions"] = "768"

    result = Settings(_env_file=None, **data)

    assert result.gemini_embedding_dimensions == 768
    assert isinstance(result.gemini_embedding_dimensions, int)


def test_credentials_are_trimmed(settings):
    data = settings.model_dump()
    data["gemini_api_key"] = " test-key "

    result = Settings(_env_file=None, **data)

    assert result.gemini_api_key.get_secret_value() == "test-key"
