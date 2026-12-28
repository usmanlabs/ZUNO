import re
from typing import Any

STANDARD_AUDIO_BITRATES = [128, 192, 320]
STANDARD_VIDEO_TIERS = (144, 240, 360, 480, 720, 1080, 1440, 2160)
MAX_QUALITY_OPTIONS = 8
AUDIO_EXTS = {"mp3", "m4a", "aac", "ogg", "opus", "wav", "flac"}
VIDEO_EXTS = {"mp4", "webm", "mov", "mkv", "avi", "3gp"}
_NOTE_TIER_RE = re.compile(r"^(\d{3,4})p\b")


def _is_present(codec: Any) -> bool:
    return isinstance(codec, str) and codec != "none"


def _snap_to_tier(value: int) -> int:
    best = min(STANDARD_VIDEO_TIERS, key=lambda t: abs(t - value))
    return best if abs(best - value) <= max(24, best * 0.12) else value


def _resolve_quality(fmt: dict[str, Any]) -> tuple[int, int]:
    """Return (standard_tier, actual_height) without mislabeling ultrawide or portrait streams."""
    w, h = fmt.get("width"), fmt.get("height")
    actual_h = int(h) if isinstance(h, (int, float)) and h > 0 else 0
    actual_w = int(w) if isinstance(w, (int, float)) and w > 0 else 0
    if actual_h < 144 and actual_w < 144:
        return 0, 0

    note = str(fmt.get("format_note") or "").strip().lower()
    m = _NOTE_TIER_RE.match(note)
    if m:
        tier = int(m.group(1))
        if tier in STANDARD_VIDEO_TIERS:
            return tier, (actual_h or tier)

    if actual_w > 0 and actual_h > 0:
        ref = max(actual_h, round(actual_w * 9 / 16)) if actual_w >= actual_h else max(actual_w, round(actual_h * 9 / 16))
        return _snap_to_tier(ref), actual_h
    return _snap_to_tier(actual_h), actual_h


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
    by_tier: dict[int, dict[str, Any]] = {}
    has_audio = False

    for fmt in info.get("formats") or []:
        if not isinstance(fmt, dict):
            continue
        ext = str(fmt.get("ext") or "").lower()
        v_ok, a_ok = _detect_streams(fmt, ext)
        has_audio = has_audio or a_ok
        if not v_ok:
            continue
        tier, actual_h = _resolve_quality(fmt)
        if tier < 144 or actual_h <= 0:
            continue
        vcodec = str(fmt.get("vcodec") or "").lower()
        is_h264 = 1 if vcodec.startswith(("avc1", "h264")) else 0
        size = _estimated_size(fmt, duration_sec)
        score = (is_h264, 1 if ext == "mp4" else 0, 1 if a_ok else 0, size or 0)
        if tier not in by_tier or score > by_tier[tier]["_score"]:
            by_tier[tier] = {
                "label": f"{tier}p",
                "height": actual_h,
                "ext": "mp4" if is_h264 else (ext or "mp4"),
                "hasAudio": a_ok,
                "estimatedSizeBytes": size,
                "_tier": tier,
                "_score": score,
            }

    sorted_items = sorted(by_tier.values(), key=lambda x: x["_tier"])
    cleaned = [{k: v for k, v in item.items() if k not in {"_score", "_tier"}} for item in sorted_items[-MAX_QUALITY_OPTIONS:]]
    supports_mp4 = len(cleaned) > 0
    supports_mp3 = has_audio or supports_mp4
    return supports_mp3, supports_mp4, cleaned, (STANDARD_AUDIO_BITRATES if supports_mp3 else [])
