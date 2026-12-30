from fastapi import APIRouter, Request

from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    return HealthResponse(
        service=request.app.state.settings.app_name,
        version=request.app.state.settings.app_version,
    )
