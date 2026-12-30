import hmac
import logging
import re
from pathlib import Path

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.rag.budget import Budget, QuotaExceeded
from app.rag.remote_budget import RemoteBudget, provider_quota_error
from app.rag.schema import ChatRequest, ChatResponse
from app.rag.security import peer_bucket
from app.rag.service import chat, fallback

CHAT_PATH = "/api/v1/chat"
MAX_BODY = 8192
LOGGER = logging.getLogger(__name__)
WORK = Path(__file__).resolve().parents[2] / ".phase6-work"


class BodyLimit:
    """Limit wire bytes before FastAPI parses JSON, even without Content-Length."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["path"].rstrip("/") != CHAT_PATH:
            await self.app(scope, receive, send)
            return
        if scope["method"] != "POST":
            await self.app(scope, receive, send)
            return
        buffer = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            block = message.get("body", b"")
            if len(buffer) + len(block) > MAX_BODY:
                await JSONResponse(
                    status_code=413, content={"detail": "Request body too large"}
                )(scope, receive, send)
                return
            buffer.extend(block)
            if not message.get("more_body", False):
                break
        delivered = False

        async def replay():
            nonlocal delivered
            if not delivered:
                delivered = True
                return {
                    "type": "http.request",
                    "body": bytes(buffer),
                    "more_body": False,
                }
            return await receive()

        await self.app(scope, replay, send)


def install_chat(app: FastAPI, settings) -> None:
    router = APIRouter(prefix="/api/v1", tags=["Portfolio assistant"])
    production = getattr(settings, "app_env", "development") == "production"
    budget = RemoteBudget(settings) if production else Budget(WORK / "usage.sqlite3")
    app.add_middleware(BodyLimit)

    @app.exception_handler(RequestValidationError)
    async def safe_validation_error(request: Request, error: RequestValidationError):
        # Never echo the submitted text, invalid credentials or validation inputs.
        return JSONResponse(status_code=422, content={"detail": "Invalid request"})

    @router.post(
        "/chat",
        response_model=ChatResponse,
        responses={429: {"model": ChatResponse}, 503: {"model": ChatResponse}},
    )
    def assistant(body: ChatRequest, request: Request):
        # Only the authenticated Express proxy can provide a trusted peer digest.
        configured = getattr(settings, "ai_proxy_token", None)
        if (
            configured is None
            and getattr(settings, "app_env", "development") == "production"
        ):
            return JSONResponse(
                status_code=503, content={"detail": "Service unavailable"}
            )
        host = request.client.host if request.client else "unknown"
        if configured is not None:
            expected = "Bearer " + configured.get_secret_value()
            supplied = request.headers.get("authorization", "")
            if not hmac.compare_digest(supplied.encode(), expected.encode()):
                return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
            claimed_peer = request.headers.get("x-dsn-peer", "")
            if re.fullmatch(r"[0-9a-f]{64}", claimed_peer):
                host = claimed_peer
        if production and (
            not getattr(settings, "quota_token", None)
            or not re.fullmatch(r"[0-9a-f]{64}", request.headers.get("x-dsn-peer", ""))
        ):
            return JSONResponse(status_code=503, content={"detail": "Service unavailable"})
        try:
            size = len((" ".join([body.question, *body.previous_questions])).encode())
            budget.reserve_chat(peer_bucket(host), size)
            return chat(body, settings, budget)
        except QuotaExceeded as error:
            LOGGER.warning("AI_QUOTA_LEDGER_LIMIT")
            return JSONResponse(
                status_code=429,
                content=fallback("rate_limited").model_dump(mode="json"),
                headers={"Retry-After": str(error.retry_after)},
            )
        except Exception as error:
            if provider_quota_error(error):
                LOGGER.warning("AI_PROVIDER_RATE_LIMITED")
                return JSONResponse(
                    status_code=429,
                    content=fallback("rate_limited").model_dump(mode="json"),
                    headers={"Retry-After": "60"},
                )
            # Fail closed; log only the exception class, not provider detail.
            LOGGER.warning("AI request unavailable: %s", type(error).__name__)
            return JSONResponse(
                status_code=503, content=fallback("unavailable").model_dump(mode="json")
            )

    app.include_router(router)
