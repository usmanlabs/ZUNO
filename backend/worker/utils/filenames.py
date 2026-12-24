import re
import shutil
from pathlib import Path

from worker.config import settings

UNSAFE_CHARS_RE = re.compile(r'[<>:"/\\|?*\x00-\x1f]+')


def sanitize_filename(name: str, fallback: str = "media") -> str:
    cleaned = UNSAFE_CHARS_RE.sub("_", name).strip(" .")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return (cleaned[:120] or fallback).rstrip(" .")


def job_temp_dir(job_id: str) -> Path:
    return settings.temp_dir / job_id


def cleanup_job_dir(job_id: str) -> None:
    target = job_temp_dir(job_id)
    if target.exists():
        shutil.rmtree(target, ignore_errors=True)
