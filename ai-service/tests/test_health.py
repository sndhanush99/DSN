import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def client(settings):
    with TestClient(create_app(settings)) as test_client:
        yield test_client


def test_health_status(client):
    response = client.get("/health")
    assert response.status_code == 200


def test_health_response(client):
    response = client.get("/health")

    assert response.json() == {
        "status": "healthy",
        "service": "DSN AI Service",
        "version": "0.1.0",
    }


@pytest.mark.parametrize(
    "path",
    ["/docs", "/redoc", "/openapi.json"],
)
def test_development_documentation(client, path):
    assert client.get(path).status_code == 200


def test_openapi_health_contract(client):
    schema = client.get("/openapi.json").json()

    assert "/health" in schema["paths"]
    assert "get" in schema["paths"]["/health"]


def test_unknown_endpoint(client):
    assert client.get("/unknown").status_code == 404


def test_invalid_health_method(client):
    assert client.post("/health").status_code == 405


@pytest.mark.parametrize(
    "path",
    ["/docs", "/redoc", "/openapi.json"],
)
def test_production_documentation_disabled(settings, path):
    production = settings.model_copy(
        update={"app_env": "production"},
    )

    with TestClient(create_app(production)) as client:
        assert client.get(path).status_code == 404


def test_production_health_available(settings):
    production = settings.model_copy(
        update={"app_env": "production"},
    )

    with TestClient(create_app(production)) as client:
        assert client.get("/health").status_code == 200
