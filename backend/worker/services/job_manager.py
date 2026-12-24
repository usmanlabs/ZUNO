from concurrent.futures import Future, ThreadPoolExecutor
import threading

from worker.config import settings
from worker.extractors.registry import get_extractor
from worker.job_schemas import JobStatusData, MediaFormat
from worker.services.downloader import run_download_job
from worker.services.job_store import ACTIVE_STATUSES, job_store
from worker.utils.errors import make_http_error
from worker.utils.filenames import cleanup_job_dir


class JobManager:
    def __init__(self) -> None:
        self._executor = ThreadPoolExecutor(max_workers=max(1, settings.max_concurrent_jobs))
        self._futures: dict[str, Future[None]] = {}
        self._lock = threading.Lock()

    def start_job(self, url: str, fmt: MediaFormat, quality: str) -> tuple[JobStatusData, bool]:
        _, platform = get_extractor(url)
        record, reused = job_store.create_or_reuse(url, platform, fmt, quality)
        if not reused:
            future = self._executor.submit(self._run_guarded, record.data.jobId)
            with self._lock:
                self._futures[record.data.jobId] = future
        return record.data, reused

    def _run_guarded(self, job_id: str) -> None:
        try:
            run_download_job(job_id)
        finally:
            with self._lock:
                self._futures.pop(job_id, None)

    def get_job(self, job_id: str) -> JobStatusData:
        record = job_store.get(job_id)
        if record is None:
            raise make_http_error(404, "JOB_NOT_FOUND", "Download job was not found.")
        return record.data

    def cancel_job(self, job_id: str) -> JobStatusData:
        record = job_store.get(job_id)
        if record is None:
            raise make_http_error(404, "JOB_NOT_FOUND", "Download job was not found.")
        if record.data.status == "cancelled":
            return record.data
        if record.data.status not in ACTIVE_STATUSES:
            raise make_http_error(409, "JOB_NOT_CANCELLABLE", "Job has already finished.")

        record.cancel_event.set()
        with self._lock:
            future = self._futures.get(job_id)
        if future and future.cancel():
            cleanup_job_dir(job_id)
            updated = job_store.update(job_id, status="cancelled", fileReady=False)
            return updated or record.data
        updated = job_store.update(job_id, status="cancelled", fileReady=False)
        return updated or record.data

    def shutdown(self) -> None:
        self._executor.shutdown(wait=False, cancel_futures=True)


job_manager = JobManager()
