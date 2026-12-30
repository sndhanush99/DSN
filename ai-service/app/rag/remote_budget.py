"""Durable, fail-closed quota reservations shared by all hosted instances."""
import re
import httpx

from app.rag.budget import QuotaExceeded


class RemoteBudget:
    def __init__(self, settings, transport=None):
        self.settings = settings
        self.transport = transport

    def reserve_chat(self, peer: str, size: int) -> None:
        if not re.fullmatch(r"peer:[0-9a-f]{64}", peer):
            raise ValueError("Invalid authenticated peer bucket")
        self._reserve("chat", peer.removeprefix("peer:"), size)

    def reserve(self, bucket: str, size: int = 0) -> None:
        if bucket not in ("generation", "embedding"):
            raise ValueError("Invalid provider bucket")
        self._reserve(bucket, "global", size)

    def _reserve(self, kind: str, peer: str, size: int) -> None:
        settings = self.settings
        if settings.quota_token is None:
            raise RuntimeError("Quota configuration unavailable")
        host = settings.supabase_url.host or ""
        if (
            settings.supabase_url.scheme != "https"
            or not re.fullmatch(r"[a-z0-9-]+\.supabase\.co", host)
            or settings.supabase_url.path not in ("", "/")
            or settings.supabase_url.port not in (None, 443)
            or settings.supabase_url.query or settings.supabase_url.fragment
        ):
            raise RuntimeError("Invalid quota origin")
        with httpx.Client(
            timeout=5.0, follow_redirects=False, transport=self.transport
        ) as client:
            response = client.post(
                str(settings.supabase_url).rstrip("/") + "/rest/v1/rpc/dsn_reserve_quota",
                headers={"apikey": settings.supabase_publishable_key.get_secret_value()},
                json={
                    "p_token": settings.quota_token.get_secret_value(),
                    "p_kind": kind,
                    "p_peer": peer,
                    "p_size": size,
                },
            )
            if response.status_code != 200:
                raise RuntimeError("Quota service unavailable")
            result = response.json()
        if (
            not isinstance(result, dict)
            or type(result.get("allowed")) is not bool
            or type(result.get("retry_after")) is not int
            or not 0 <= result["retry_after"] <= 86401
            or (result["allowed"] != (result["retry_after"] == 0))
        ):
            raise RuntimeError("Invalid quota service response")
        if not result["allowed"]:
            raise QuotaExceeded(result["retry_after"])


def provider_quota_error(error: Exception) -> bool:
    # Inspect only numeric status, never provider messages or visitor input.
    seen = set()
    current = error
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        if getattr(current, "status_code", None) == 429 or getattr(current, "code", None) == 429:
            return True
        current = current.__cause__ or current.__context__
    return False
