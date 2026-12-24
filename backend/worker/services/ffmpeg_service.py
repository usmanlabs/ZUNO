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
    src: Path,
    out_dir: Path,
    fmt: str,
    quality: str,
    title: str,
    artist: str | None,
    cancel_event: threading.Event,
    deadline: float,
) -> Path:
    ensure_free_space()
    if not shutil.which("ffmpeg"):
        raise FfmpegError("FFMPEG_MISSING", "FFmpeg is not installed on the worker.", 500, False)

    out_path = out_dir / f"output.{fmt}"
    if fmt == "mp3":
        bitrate = quality if quality in {"128", "192", "320"} else "192"
        cmd = [
            "ffmpeg", "-y", "-i", str(src), "-vn",
            "-c:a", "libmp3lame", "-b:a", f"{bitrate}k", "-id3v2_version", "3",
            "-metadata", f"title={title}", "-metadata", f"artist={artist or ''}",
            str(out_path),
        ]
    elif src.suffix.lower() == ".mp4":
        cmd = ["ffmpeg", "-y", "-i", str(src), "-c", "copy", "-movflags", "+faststart", str(out_path)]
    else:
        cmd = ["ffmpeg", "-y", "-i", str(src), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out_path)]

    _run_ffmpeg(cmd, cancel_event, deadline)
    if not out_path.exists() or out_path.stat().st_size == 0:
        raise FfmpegError("FFMPEG_FAILED", "FFmpeg produced an empty output file.", 500, True)
    if src != out_path and src.exists():
        src.unlink(missing_ok=True)
    return out_path
