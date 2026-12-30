from fastapi import FastAPI

from app.api.routes.health import router as health_router
from app.core.config import Settings, get_settings
from app.rag.api import install_chat


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings if settings is not None else get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Gemini-powered RAG portfolio assistant for DSN.",
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url="/redoc" if settings.app_env != "production" else None,
        openapi_url=("/openapi.json" if settings.app_env != "production" else None),
    )

    app.state.settings = settings
    app.include_router(health_router)
    install_chat(app, settings)

    return app
