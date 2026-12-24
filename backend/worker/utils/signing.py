from datetime import datetime, timezone
import hashlib
import hmac

from worker.config import settings


def sign_file_token(job_id: str, expires_epoch: int) -> str:
    payload = f"{job_id}:{expires_epoch}".encode()
    secret = settings.signing_secret.encode()
    return hmac.new(secret, payload, hashlib.sha256).hexdigest()


def verify_file_token(job_id: str, expires_epoch: int, sig: str) -> bool:
    if expires_epoch < int(datetime.now(timezone.utc).timestamp()):
        return False
    expected = sign_file_token(job_id, expires_epoch)
    return hmac.compare_digest(expected, sig)


def parse_iso_epoch(iso_str: str | None) -> int:
    if not iso_str:
        return 0
    return int(datetime.fromisoformat(iso_str).timestamp())
