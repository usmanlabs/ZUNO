from dataclasses import dataclass, field
from datetime import datetime, timezone
import threading
from typing import Any
from uuid import uuid4

from worker.job_schemas import JobError, JobStatusData, MediaFormat

ACTIVE_STATUSES = {"queued", "downloading", "processing"}
MAX_STORED_JOBS = 200


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class JobRecord:
    data: JobStatusData
    cancel_event: threading.Event = field(default_factory=threading.Event)
    file_path: str | None = None


class JobStore:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._jobs: dict[str, JobRecord] = {}
        self._active_keys: dict[tuple[str, str, str], str] = {}

    def create_or_reuse(self, url: str, platform: str, fmt: MediaFormat, quality: str) -> tuple[JobRecord, bool]:
        key = (url.strip(), fmt, quality.strip().lower())
        with self._lock:
            existing_id = self._active_keys.get(key)
            existing = self._jobs.get(existing_id) if existing_id else None
            if existing and existing.data.status in ACTIVE_STATUSES and not existing.cancel_event.is_set():
                return existing, True
            self._active_keys.pop(key, None)
            job_id, now = uuid4().hex[:16], _now_iso()
            record = JobRecord(data=JobStatusData(
                jobId=job_id, url=key[0], platform=platform, format=fmt,
                quality=key[2], status="queued", createdAt=now, updatedAt=now,
            ))
            self._jobs[job_id] = record
            self._active_keys[key] = job_id
            self._trim_locked()
            return record, False

    def get(self, job_id: str) -> JobRecord | None:
        with self._lock:
            return self._jobs.get(job_id)

    def snapshot(self) -> list[JobRecord]:
        with self._lock:
            return list(self._jobs.values())

    def update(self, job_id: str, file_path: str | None = None, **fields: Any) -> JobStatusData | None:
        with self._lock:
            record = self._jobs.get(job_id)
            if record is None:
                return None
            if record.cancel_event.is_set() and fields.get("status") in {"downloading", "processing", "completed"}:
                return record.data
            record.data = record.data.model_copy(update={**fields, "updatedAt": _now_iso()})
            if file_path is not None:
                record.file_path = file_path
            if record.data.status not in ACTIVE_STATUSES:
                self._active_keys.pop((record.data.url, record.data.format, record.data.quality), None)
            return record.data

    def mark_error(self, job_id: str, code: str, message: str, retryable: bool = False) -> JobStatusData | None:
        return self.update(job_id, status="failed", fileReady=False, error=JobError(code=code, message=message, retryable=retryable))

    def _trim_locked(self) -> None:
        if len(self._jobs) <= MAX_STORED_JOBS:
            return
        done = [j for j, r in self._jobs.items() if r.data.status not in ACTIVE_STATUSES]
        for jid in done[: len(self._jobs) - MAX_STORED_JOBS]:
            self._jobs.pop(jid, None)

job_store = JobStore()
