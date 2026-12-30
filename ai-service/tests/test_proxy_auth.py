from unittest.mock import patch

from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.main import create_app
from app.rag.service import fallback


def test_proxy_auth_rejects_missing_and_wrong_token_without_using_quota(settings):
    token = "test-only-shared-token-not-a-real-secret"
    secured = settings.model_copy(update={"ai_proxy_token": SecretStr(token)})
    with (
        patch("app.rag.api.Budget.reserve") as reserve,
        patch("app.rag.api.chat") as chat,
        TestClient(create_app(secured)) as client,
    ):
        for headers in ({}, {"Authorization": "Bearer wrong"}):
            response = client.post(
                "/api/v1/chat", json={"question": "test"}, headers=headers
            )
            assert response.status_code == 401
        reserve.assert_not_called()
        chat.assert_not_called()


def test_authenticated_proxy_passes_trusted_peer_to_existing_budget(settings):
    token = "test-only-shared-token-not-a-real-secret"
    secured = settings.model_copy(update={"ai_proxy_token": SecretStr(token)})
    with (
        patch("app.rag.api.Budget.reserve") as reserve,
        patch("app.rag.api.peer_bucket", return_value="peer:test") as peer,
        patch("app.rag.api.chat", return_value=fallback("contact")),
        TestClient(create_app(secured)) as client,
    ):
        response = client.post(
            "/api/v1/chat",
            json={"question": "Contact"},
            headers={"Authorization": f"Bearer {token}", "X-DSN-Peer": "a" * 64},
        )
        assert response.status_code == 200
        assert response.json()["status"] == "contact"
        peer.assert_called_once_with("a" * 64)
        assert reserve.call_count == 2


def test_production_without_proxy_token_fails_closed(settings):
    secured = settings.model_copy(update={"app_env": "production"})
    with (
        patch("app.rag.api.Budget.reserve") as reserve,
        TestClient(create_app(secured)) as client,
    ):
        response = client.post("/api/v1/chat", json={"question": "test"})
        assert response.status_code == 503
        reserve.assert_not_called()
