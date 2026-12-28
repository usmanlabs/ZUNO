import re
from urllib.parse import parse_qs, urlparse

from worker.utils.errors import make_http_error

YOUTUBE_COLLECTION_ERROR = (
    "Playlist and channel downloads aren't supported yet. "
    "Please paste a link to a single video instead."
)
_YOUTUBE_HOSTS = ("youtube.com", "youtu.be", "youtube-nocookie.com")
_LIVE_HANDLE_RE = re.compile(r"^/@[^/]+/live$")


def is_youtube_collection_url(url: str) -> bool:
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower().rstrip(".")
    if not any(host == h or host.endswith(f".{h}") for h in _YOUTUBE_HOSTS):
        return False
    if host == "youtu.be" or host.endswith(".youtu.be"):
        return False
    path = parsed.path.lower().rstrip("/") or "/"
    if path == "/playlist" or path == "/channel" or path.startswith(("/channel/", "/c/", "/user/", "/browse/", "/feed/")):
        return True
    if path == "/watch":
        qs = parse_qs(parsed.query)
        if not qs.get("v") and "list" in qs:
            return True
    if path.startswith("/@"):
        return not bool(_LIVE_HANDLE_RE.match(path))
    return False


def ensure_single_media_url(url: str) -> None:
    if is_youtube_collection_url(url):
        raise make_http_error(422, "UNSUPPORTED_URL", YOUTUBE_COLLECTION_ERROR, retryable=False)
