import asyncio
from typing import Any

import yt_dlp

from worker.config import settings
from worker.extractors.registry import get_extractor
from worker.schemas import ExtractData, VideoQualityOption
from worker.services.format_parser import parse_formats
from worker.utils.errors import make_http_error, map_ytdlp_error
from worker.utils.url_rules import ensure_single_media_url

EXTRACT_TIMEOUT_SEC = 35


def _run_extract(url: str, options: dict[str, Any]) -> dict[str, Any]:
    with yt_dlp.YoutubeDL(options) as ydl:
        info = ydl.extract_info(url, download=False)
    if not isinstance(info, dict):
        raise make_http_error(502, "EXTRACTION_FAILED", "No media metadata returned.", retryable=True)
    if "entries" in info and info["entries"]:
        first = next((e for e in info["entries"] if isinstance(e, dict)), None)
        if first is None:
            raise make_http_error(404, "MEDIA_UNAVAILABLE", "Playlist or page contains no playable items.")
        return first
    return info


async def extract_media_info(url: str) -> ExtractData:
    ensure_single_media_url(url)
    extractor, platform = get_extractor(url)
    options = extractor.build_options()

    try:
        info = await asyncio.wait_for(
            asyncio.to_thread(_run_extract, url, options),
            timeout=EXTRACT_TIMEOUT_SEC,
        )
    except asyncio.TimeoutError:
        raise make_http_error(504, "EXTRACTION_TIMEOUT", "Media extraction timed out.", retryable=True)
    except Exception as exc:
        raise map_ytdlp_error(exc)

    if info.get("is_live"):
        raise make_http_error(422, "LIVE_STREAM_UNSUPPORTED", "Live streams are not supported.")

    raw_duration = info.get("duration")
    duration_sec = int(raw_duration) if isinstance(raw_duration, (int, float)) and raw_duration > 0 else None
    if duration_sec and duration_sec > settings.max_duration_seconds:
        raise make_http_error(422, "DURATION_LIMIT", "Media exceeds the maximum allowed duration.")

    supports_mp3, supports_mp4, raw_qualities, audio_bitrates = parse_formats(info, duration_sec)
    if not supports_mp3 and not supports_mp4:
        raise make_http_error(422, "NO_FORMATS", "No downloadable audio or video formats were found.")

    return ExtractData(
        url=info.get("webpage_url") or url,
        platform=platform,
        title=str(info.get("title") or "Untitled Media"),
        author=info.get("uploader") or info.get("channel") or None,
        thumbnail=info.get("thumbnail") or None,
        durationSec=duration_sec,
        supportsMp3=supports_mp3,
        supportsMp4=supports_mp4,
        videoQualities=[VideoQualityOption(**q) for q in raw_qualities],
        audioBitrates=audio_bitrates,
    )
