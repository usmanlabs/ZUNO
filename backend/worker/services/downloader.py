import threading
import time
from typing import Any

from worker.config import settings
from worker.extractors.registry import get_extractor
from worker.services.download_exec import JobCancelled, JobTimeout, execute_download
from worker.services.job_store import job_store
from worker.utils.filenames import cleanup_job_dir, job_temp_dir

JOB_TIMEOUT_SEC = 300


def build_format_spec(fmt: str, quality: str) -> str:
    if fmt == "mp3":
        return "bestaudio/best"
    digits = quality[:-1] if quality.endswith("p") else quality
    height = int(digits) if digits.isdigit() else 720
    return (
        f"bestvideo[height<={height}][ext=mp4]+bestaudio[ext=m4a]/"
        f"bestvideo[height<={height}]+bestaudio/"
        f"best[height<={height}][ext=mp4]/best[height<={height}]/best"
    )


def _make_progress_hook(job_id: str, cancel_event: threading.Event, deadline: float):
    def hook(d: dict[str, Any]) -> None:
        if cancel_event.is_set():
            raise JobCancelled()
        if time.monotonic() > deadline:
            raise JobTimeout()
        if d.get("status") != "downloading":
            return
        downloaded = int(d.get("downloaded_bytes") or 0)
        total = d.get("total_bytes") or d.get("total_bytes_estimate")
        total_int = int(total) if isinstance(total, (int, float)) and total > 0 else None
        pct = round(min(75.0, (downloaded / total_int) * 75.0), 1) if total_int else 0.0
        eta = int(d["eta"]) if isinstance(d.get("eta"), (int, float)) else None
        spd = float(d["speed"]) if isinstance(d.get("speed"), (int, float)) else None
        job_store.update(
            job_id,
            status="downloading",
            progress=pct,
            downloadedBytes=downloaded,
            totalBytes=total_int,
            speed=spd,
            etaSec=eta,
        )

    return hook


def run_download_job(job_id: str) -> None:
    record = job_store.get(job_id)
    if record is None or record.cancel_event.is_set():
        job_store.update(job_id, status="cancelled", fileReady=False)
        cleanup_job_dir(job_id)
        return
    job_dir = job_temp_dir(job_id)
    job_dir.mkdir(parents=True, exist_ok=True)
    deadline = time.monotonic() + JOB_TIMEOUT_SEC
    extractor, _ = get_extractor(record.data.url)
    opts = {
        **extractor.build_options(),
        "skip_download": False,
        "simulate": False,
        "format": build_format_spec(record.data.format, record.data.quality),
        "outtmpl": str(job_dir / "media.%(ext)s"),
        "max_filesize": settings.max_file_size_mb * 1024 * 1024,
        "progress_hooks": [_make_progress_hook(job_id, record.cancel_event, deadline)],
        "overwrites": True,
    }
    if record.data.format == "mp4":
        opts["merge_output_format"] = "mp4"
    execute_download(
        job_id, record.data.url, record.data.format, record.data.quality,
        record.cancel_event, job_dir, opts, deadline,
    )
