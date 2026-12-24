import asyncio
from datetime import datetime, timezone
import shutil
import time

from worker.config import settings
from worker.services.job_store import job_store
from worker.utils.filenames import cleanup_job_dir
from worker.utils.signing import parse_iso_epoch

SWEEP_INTERVAL_SEC = 60


def sweep_expired_files() -> int:
    now_epoch = int(datetime.now(timezone.utc).timestamp())
    removed = 0
    for rec in job_store.snapshot():
        if rec.data.status == "completed" and rec.data.expiresAt:
            if parse_iso_epoch(rec.data.expiresAt) <= now_epoch:
                cleanup_job_dir(rec.data.jobId)
                job_store.update(rec.data.jobId, status="expired", fileReady=False)
                removed += 1

    cutoff = time.time() - (settings.file_ttl_minutes * 60)
    if settings.temp_dir.exists():
        for entry in settings.temp_dir.iterdir():
            if entry.is_dir() and job_store.get(entry.name) is None and entry.stat().st_mtime < cutoff:
                shutil.rmtree(entry, ignore_errors=True)
                removed += 1
    return removed


async def run_cleanup_loop() -> None:
    while True:
        await asyncio.sleep(SWEEP_INTERVAL_SEC)
        sweep_expired_files()
