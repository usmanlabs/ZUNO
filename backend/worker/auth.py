import hmac

from fastapi import Header, HTTPException

from worker.config import settings


async def verify_api_key(x_api_key: str | None = Header(default=None)) -> None:
    if not x_api_key or not hmac.compare_digest(x_api_key, settings.api_key):
        raise HTTPException(
            status_code=401,
            detail={
                "code": "UNAUTHORIZED",
                "message": "Invalid or missing worker API key.",
                "retryable": False,
            },
        )
