from datetime import datetime, timedelta, timezone
from pathlib import Path
import threading
import time
from typing import Any

import yt_dlp

from worker.config import settings
from worker.services.ffmpeg_service import FfmpegError, ensure_free_space, process_media
from worker.services.job_store import job_store
from worker.utils.errors import map_ytdlp_error
from worker.utils.filenames import cleanup_job_dir, sanitize_filename


class JobCancelled(Exception):
    pass


class JobTimeout(Exception):
    pass


def find_downloaded_file(job_dir: Path) -> Path | None:
    files = [p for p in job_dir.iterdir() if p.is_file() and p.suffix not in {".part", ".ytdl"}]
    return max(files, key=lambda p: p.stat().st_size) if files else None


def execute_download(
    job_id: str, url: str, fmt: str, quality: str,
    cancel_event: threading.Event, job_dir: Path, opts: dict[str, Any], deadline: float,
) -> None:
    try:
        ensure_free_space()
        job_store.update(job_id, status="downloading", progress=0.0)
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
        if cancel_event.is_set():
            raise JobCancelled()
        raw_file = find_downloaded_file(job_dir)
        if not raw_file or raw_file.stat().st_size == 0:
            raise RuntimeError("Downloaded file is missing or empty.")

        title = str((info or {}).get("title") or "media")
        artist = (info or {}).get("uploader") or (info or {}).get("channel")
        job_store.update(job_id, status="processing", progress=80.0, title=title)
        final_file = process_media(raw_file, job_dir, fmt, quality, title, artist, cancel_event, deadline)
        size = final_file.stat().st_size
        expires_at = (datetime.now(timezone.utc) + timedelta(minutes=settings.file_ttl_minutes)).isoformat()
        job_store.update(
            job_id, status="completed", progress=100.0, title=title,
            fileName=f"{sanitize_filename(title)}.{fmt}", downloadedBytes=size,
            totalBytes=size, etaSec=0, fileReady=True, expiresAt=expires_at, file_path=str(final_file),
        )
    except JobCancelled:
        cleanup_job_dir(job_id)
        job_store.update(job_id, status="cancelled", fileReady=False)
    except JobTimeout:
        cleanup_job_dir(job_id)
        job_store.mark_error(job_id, "DOWNLOAD_TIMEOUT", "Download timed out.", retryable=True)
    except FfmpegError as exc:
        cleanup_job_dir(job_id)
        if exc.code == "JOB_CANCELLED" or cancel_event.is_set():
            job_store.update(job_id, status="cancelled", fileReady=False)
        else:
            job_store.mark_error(job_id, exc.code, exc.message, exc.retryable)
    except Exception as exc:
        cleanup_job_dir(job_id)
        if cancel_event.is_set():
            job_store.update(job_id, status="cancelled", fileReady=False)
            return
        print(f"[Worker] Job {job_id} error: {exc!r}")
        mapped = map_ytdlp_error(exc)
        detail = mapped.detail if isinstance(mapped.detail, dict) else {}
        job_store.mark_error(job_id, str(detail.get("code") or "DOWNLOAD_FAILED"), str(detail.get("message") or "Download failed."), bool(detail.get("retryable", True)))
