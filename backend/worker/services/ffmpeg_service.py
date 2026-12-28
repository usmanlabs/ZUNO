import json
from pathlib import Path
import shutil
import subprocess
import threading
import time

from worker.config import settings

MIN_FREE_BYTES = 50 * 1024 * 1024


class FfmpegError(Exception):
    def __init__(self, code: str, message: str, status: int = 500, retryable: bool = False) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.retryable = retryable


def ensure_free_space() -> None:
    settings.temp_dir.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(settings.temp_dir).free < MIN_FREE_BYTES:
        raise FfmpegError("INSUFFICIENT_STORAGE", "Insufficient temporary storage on worker.", 507, True)


def probe_media_streams(path: Path) -> tuple[bool, bool, str | None, str | None]:
    """Return (has_video, has_audio, video_codec, audio_codec) using ffprobe."""
    if not path.exists() or path.stat().st_size == 0:
        raise FfmpegError("INVALID_MEDIA_OUTPUT", "Media file is missing or empty.", 500, True)
    cmd = ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name", "-of", "json", str(path)]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
    if proc.returncode != 0:
        raise FfmpegError("INVALID_MEDIA_OUTPUT", "Media file is unreadable or corrupted.", 500, True)
    try:
        streams = json.loads(proc.stdout).get("streams") or []
    except Exception:
        raise FfmpegError("INVALID_MEDIA_OUTPUT", "Failed to parse media stream metadata.", 500, True)
    v_codec = next((s.get("codec_name") for s in streams if s.get("codec_type") == "video"), None)
    a_codec = next((s.get("codec_name") for s in streams if s.get("codec_type") == "audio"), None)
    return (v_codec is not None, a_codec is not None, v_codec, a_codec)


def _run_ffmpeg(cmd: list[str], cancel_event: threading.Event, deadline: float) -> None:
    proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    try:
        while proc.poll() is None:
            if cancel_event.is_set():
                proc.terminate()
                raise FfmpegError("JOB_CANCELLED", "Download cancelled.", 499, False)
            if time.monotonic() > deadline:
                proc.terminate()
                raise FfmpegError("PROCESSING_TIMEOUT", "Media processing timed out.", 504, True)
            time.sleep(0.2)
        if proc.returncode != 0:
            err = (proc.stderr.read().decode(errors="ignore") if proc.stderr else "").strip()
            raise FfmpegError("FFMPEG_FAILED", f"FFmpeg failed: {err[-180:] or 'unknown error'}", 500, True)
    finally:
        if proc.poll() is None:
            proc.kill()


def process_media(
    src: Path, out_dir: Path, fmt: str, quality: str, title: str, artist: str | None,
    cancel_event: threading.Event, deadline: float,
) -> Path:
    ensure_free_space()
    if not shutil.which("ffmpeg"):
        raise FfmpegError("FFMPEG_MISSING", "FFmpeg is not installed on the worker.", 500, False)

    out_path = out_dir / f"output.{fmt}"
    if fmt == "mp3":
        bitrate = quality if quality in {"128", "192", "320"} else "192"
        cmd = [
            "ffmpeg", "-y", "-i", str(src), "-vn", "-c:a", "libmp3lame", "-b:a", f"{bitrate}k",
            "-id3v2_version", "3", "-metadata", f"title={title}", "-metadata", f"artist={artist or ''}", str(out_path),
        ]
    else:
        _, _, _, a_codec = probe_media_streams(src)
        if src.suffix.lower() == ".mp4" and a_codec in {"aac", "mp3", "alac"}:
            cmd = ["ffmpeg", "-y", "-i", str(src), "-c", "copy", "-movflags", "+faststart", str(out_path)]
        else:
            cmd = ["ffmpeg", "-y", "-i", str(src), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out_path)]

    _run_ffmpeg(cmd, cancel_event, deadline)
    has_video, has_audio, _, _ = probe_media_streams(out_path)
    if fmt == "mp4" and (not has_video or not has_audio):
        raise FfmpegError("INVALID_MEDIA_OUTPUT", "Processed MP4 is missing required video or audio stream.", 500, True)
    if fmt == "mp3" and not has_audio:
        raise FfmpegError("INVALID_MEDIA_OUTPUT", "Processed MP3 is missing an audio stream.", 500, True)
    if src != out_path and src.exists():
        src.unlink(missing_ok=True)
    return out_path
