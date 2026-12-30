"""Hosted Vercel entry point; local uvicorn factory remains unchanged."""
import os
import logging

from app.core.config import Settings
from app.main import create_app

if os.environ.get("VERCEL") != "1" or os.environ.get("VERCEL_ENV") not in (
    "preview", "production"
):
    raise RuntimeError("Hosted runtime environment required")

settings = Settings(_env_file=None)
if (
    settings.app_env != "production"
    or not settings.ai_proxy_token
    or not settings.quota_token
    or settings.semantic_mode == "local"
):
    raise RuntimeError("Invalid hosted AI configuration")

# First deployments may have VERCEL_ENV=production even on a preview-only project.
# Gemini requires a separately approved, protected *preview* deployment, never
# an unrestricted public or production-environment deployment.
if settings.semantic_mode == "approved_preview" and (
    os.environ.get("VERCEL_ENV") != "preview"
    or os.environ.get("DSN_STAGE") != "preview"
):
    raise RuntimeError("Semantic generation is restricted to approved previews")

logging.basicConfig(level=logging.WARNING)
logging.getLogger("app.rag.service").setLevel(logging.INFO)
app = create_app(settings)
