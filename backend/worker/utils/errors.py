from fastapi import HTTPException
from yt_dlp.utils import DownloadError, UnsupportedError


def make_http_error(status: int, code: str, message: str, retryable: bool = False) -> HTTPException:
    return HTTPException(
        status_code=status,
        detail={"code": code, "message": message, "retryable": retryable},
    )


def map_ytdlp_error(exc: Exception) -> HTTPException:
    if isinstance(exc, HTTPException):
        return exc
    if isinstance(exc, UnsupportedError):
        return make_http_error(422, "UNSUPPORTED_URL", "This URL is not supported for extraction.")

    text = str(exc).lower()
    if "unsupported url" in text:
        return make_http_error(422, "UNSUPPORTED_URL", "This URL is not supported for extraction.")
    if "drm" in text:
        return make_http_error(422, "DRM_PROTECTED", "DRM-protected media cannot be downloaded.")
    if any(k in text for k in ("max-filesize", "max_filesize", "file is larger than max")):
        return make_http_error(413, "FILE_TOO_LARGE", "Media exceeds the maximum allowed file size.")
    if "requested format is not available" in text:
        return make_http_error(422, "FORMAT_UNAVAILABLE", "Requested format or quality is not available.")
    if any(k in text for k in ("private", "video unavailable", "has been removed", "not available", "404")):
        return make_http_error(404, "MEDIA_UNAVAILABLE", "Media is private, removed, or unavailable.")
    if any(k in text for k in ("sign in", "login", "age", "cookies", "confirm you're not a bot")):
        return make_http_error(403, "AUTH_REQUIRED", "Platform requires login or verification to access this media.")
    if "403" in text:
        return make_http_error(403, "DOWNLOAD_FORBIDDEN", "Upstream blocked the stream (HTTP 403). Please tap Retry.", retryable=True)
    if isinstance(exc, (TimeoutError, DownloadError)) and "timed out" in text:
        return make_http_error(504, "EXTRACTION_TIMEOUT", "Media extraction timed out.", retryable=True)
    return make_http_error(502, "EXTRACTION_FAILED", "Failed to extract media information.", retryable=True)
