from typing import Any

STANDARD_AUDIO_BITRATES = [128, 192, 320]
MAX_QUALITY_OPTIONS = 8
AUDIO_EXTS = {"mp3", "m4a", "aac", "ogg", "opus", "wav", "flac"}
VIDEO_EXTS = {"mp4", "webm", "mov", "mkv", "avi", "3gp"}


def _is_present(codec: Any) -> bool:
    return isinstance(codec, str) and codec != "none"


def _quality_pixels(fmt: dict[str, Any]) -> int:
    w, h = fmt.get("width"), fmt.get("height")
    if isinstance(w, (int, float)) and isinstance(h, (int, float)) and w > 0 and h > 0:
        return int(min(w, h))
    return int(h) if isinstance(h, (int, float)) and h > 0 else 0


def _estimated_size(fmt: dict[str, Any], duration_sec: int | None) -> int | None:
    size = fmt.get("filesize") or fmt.get("filesize_approx")
    if isinstance(size, (int, float)) and size > 0:
        return int(size)
    tbr = fmt.get("tbr")
    if duration_sec and isinstance(tbr, (int, float)) and tbr > 0:
        return int((tbr * 1000 / 8) * duration_sec)
    return None


def _detect_streams(fmt: dict[str, Any], ext: str) -> tuple[bool, bool]:
    vcodec, acodec = fmt.get("vcodec"), fmt.get("acodec")
    if vcodec is None and acodec is None:
        return ext in VIDEO_EXTS, ext in AUDIO_EXTS or ext in VIDEO_EXTS
    return _is_present(vcodec), _is_present(acodec)


def parse_formats(
    info: dict[str, Any],
    duration_sec: int | None,
) -> tuple[bool, bool, list[dict[str, Any]], list[int]]:
    by_quality: dict[int, dict[str, Any]] = {}
    has_audio = False

    for fmt in info.get("formats") or []:
        if not isinstance(fmt, dict):
            continue
        ext = str(fmt.get("ext") or "").lower()
        v_ok, a_ok = _detect_streams(fmt, ext)
        has_audio = has_audio or a_ok
        px = _quality_pixels(fmt) if v_ok else 0
        if px < 144:
            continue
        size = _estimated_size(fmt, duration_sec)
        score = (1 if ext == "mp4" else 0, 1 if a_ok else 0, size or 0)
        if px not in by_quality or score > by_quality[px]["_score"]:
            by_quality[px] = {
                "label": f"{px}p",
                "height": px,
                "ext": ext or "mp4",
                "hasAudio": a_ok,
                "estimatedSizeBytes": size,
                "_score": score,
            }

    sorted_items = sorted(by_quality.values(), key=lambda x: x["height"])
    cleaned = [{k: v for k, v in item.items() if k != "_score"} for item in sorted_items[-MAX_QUALITY_OPTIONS:]]
    supports_mp4 = len(cleaned) > 0
    supports_mp3 = has_audio or supports_mp4
    return supports_mp3, supports_mp4, cleaned, (STANDARD_AUDIO_BITRATES if supports_mp3 else [])
