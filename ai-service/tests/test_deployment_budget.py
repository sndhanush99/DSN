from unittest.mock import patch

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.main import create_app
from app.rag.budget import QuotaExceeded
from app.rag.remote_budget import RemoteBudget, provider_quota_error

TOKEN = "a" * 64
PEER = "b" * 64


def test_shared_budget_accepts_and_denies_across_instances(settings):
    requests = []
    def handler(req):
        requests.append(req)
        allowed = len(requests) == 1
        return httpx.Response(200, json={"allowed": allowed, "retry_after": 0 if allowed else 61})
    configured = settings.model_copy(update={"quota_token": SecretStr(TOKEN)})
    a = RemoteBudget(configured, httpx.MockTransport(handler))
    b = RemoteBudget(configured, httpx.MockTransport(handler))
    a.reserve_chat("peer:" + PEER, 20)
    with pytest.raises(QuotaExceeded, match="budget exhausted"):
        b.reserve_chat("peer:" + PEER, 20)
    assert len(requests) == 2
    assert all(req.url.path == "/rest/v1/rpc/dsn_reserve_quota" for req in requests)


@pytest.mark.parametrize("status,body", [
    (403, {"error": "private"}),
    (200, {"allowed": True, "retry_after": 1}),
    (200, {"allowed": "true", "retry_after": 0}),
    (200, {"allowed": False, "retry_after": 0}),
])
def test_quota_backend_failure_is_not_an_allow(settings, status, body):
    configured = settings.model_copy(update={"quota_token": SecretStr(TOKEN)})
    budget = RemoteBudget(configured, httpx.MockTransport(lambda _: httpx.Response(status, json=body)))
    with pytest.raises(RuntimeError):
        budget.reserve("generation", 10)


def test_production_requires_authenticated_peer_and_shared_quota(settings):
    config = settings.model_copy(update={
        "app_env": "production", "ai_proxy_token": SecretStr(TOKEN),
        "quota_token": SecretStr(TOKEN), "semantic_mode": "disabled",
    })
    with patch("app.rag.api.RemoteBudget.reserve_chat") as reserve:
        with TestClient(create_app(config)) as client:
            response = client.post("/api/v1/chat", json={"question": "hello"},
                                   headers={"Authorization": "Bearer " + TOKEN})
            assert response.status_code == 503
        reserve.assert_not_called()


def test_provider_429_is_recognized_without_error_text():
    class ProviderError(Exception):
        code = 429
    assert provider_quota_error(ProviderError("private payload"))
    assert not provider_quota_error(RuntimeError("429"))


def test_semantic_path_uses_verified_matches_and_selector_only_when_enabled(settings):
    from types import SimpleNamespace
    from app.rag.catalog import Record
    from app.rag.schema import ChatRequest, Match, Selection
    from app.rag.service import chat

    record = Record("projects", "demo", "projects", "Demo", {"Description": ("Description: Public demo.",)})
    match = Match(chunk_id="c" * 64, source_table="projects", source_id="demo",
                  section="projects", title="Demo", content="Description: Public demo.", similarity=0.8)
    intent = SimpleNamespace(section="projects", context=None, followup=False, text="public demo", fields=())
    catalog = SimpleNamespace(filter_matches=lambda items: items)
    question = ChatRequest(question="What makes the public demo relevant?")
    with (
        patch("app.rag.service.interpret", return_value=intent),
        patch("app.rag.service.direct", return_value=None),
        patch("app.rag.service.relevant_records", return_value=[record]),
        patch("app.rag.service.PortfolioDB") as db,
        patch("app.rag.service.load_catalog", return_value=catalog),
        patch("app.rag.service.GeminiEmbeddings") as embeddings,
        patch("app.rag.service.GeminiSelector") as selector,
    ):
        vector = [1.0] + [0.0] * 767
        embeddings.return_value.embed.return_value = vector
        db.return_value.matches.return_value = [match]
        selector.return_value.choose.return_value = Selection(evidence_ids=[1])
        disabled = settings.model_copy(update={"semantic_mode": "disabled"})
        assert chat(question, disabled, None).status == "insufficient_context"
        embeddings.assert_not_called()
        selector.assert_not_called()
        result = chat(question, settings, None)
        assert result.status == "answered"
        assert result.sources[0].source_id == "demo"
        db.return_value.matches.assert_called_once()
        selector.return_value.choose.assert_called_once()
        assert selector.return_value.choose.call_args.args[2][0]["text"] == "Description: Public demo."
