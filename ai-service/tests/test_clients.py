from unittest.mock import patch

from app.clients.gemini import create_gemini_client
from app.clients.supabase import create_supabase_client


def test_gemini_client_configuration(settings):
    with patch("app.clients.gemini.genai.Client") as factory:
        client = create_gemini_client(settings)

        assert client is factory.return_value

        arguments = factory.call_args.kwargs

        assert arguments["api_key"] == "test-gemini-key"
        assert arguments["http_options"].timeout == 30000


def test_supabase_client_configuration(settings):
    with patch("app.clients.supabase.create_client") as factory:
        client = create_supabase_client(settings)

        assert client is factory.return_value

        factory.assert_called_once_with(
            "https://test-project.supabase.co",
            "sb_publishable_test",
        )
