from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, Query
from fastapi.responses import FileResponse

from worker.auth import verify_api_key
from worker.config import settings
from worker.job_schemas import FileInfoData, FileInfoResponse
from worker.services.job_store import job_store
from worker.utils.errors import make_http_error
from worker.utils.filenames import cleanup_job_dir
from worker.utils.signing import parse_iso_epoch, sign_file_token, verify_file_token

router = APIRouter()
MIME_TYPES = {"mp3": "audio/mpeg", "mp4": "video/mp4"}


@router.get("/jobs/{job_id}/file", response_model=FileInfoResponse, dependencies=[Depends(verify_api_key)])
async def get_job_file_info(job_id: str) -> FileInfoResponse:
    record = job_store.get(job_id)
    if record is None:
        raise make_http_error(404, "JOB_NOT_FOUND", "Download job was not found.")
    if record.data.status == "expired":
        raise make_http_error(410, "FILE_EXPIRED", "Download link has expired.")
    if record.data.status != "completed" or not record.data.fileReady or not record.file_path:
        raise make_http_error(409, "FILE_NOT_READY", "File is not ready for download.")

    file_path = Path(record.file_path)
    expires_epoch = parse_iso_epoch(record.data.expiresAt)
    now_epoch = int(datetime.now(timezone.utc).timestamp())
    if not file_path.exists() or expires_epoch <= now_epoch:
        cleanup_job_dir(job_id)
        job_store.update(job_id, status="expired", fileReady=False)
        raise make_http_error(410, "FILE_EXPIRED", "Download link has expired.")

    sig = sign_file_token(job_id, expires_epoch)
    download_url = f"{settings.public_worker_url}/files/{job_id}?expires={expires_epoch}&sig={sig}"
    return FileInfoResponse(
        data=FileInfoData(
            jobId=job_id,
            fileName=record.data.fileName or file_path.name,
            mimeType=MIME_TYPES.get(record.data.format, "application/octet-stream"),
            sizeBytes=file_path.stat().st_size,
            expiresAt=record.data.expiresAt or "",
            downloadUrl=download_url,
        )
    )


@router.get("/files/{job_id}")
async def download_signed_file(job_id: str, expires: int = Query(...), sig: str = Query(...)) -> FileResponse:
    if not verify_file_token(job_id, expires, sig):
        raise make_http_error(403, "INVALID_OR_EXPIRED_LINK", "Download link is invalid or expired.")
    record = job_store.get(job_id)
    if record is None or not record.file_path or not Path(record.file_path).exists():
        raise make_http_error(410, "FILE_EXPIRED", "File is no longer available.")
    return FileResponse(
        path=record.file_path,
        media_type=MIME_TYPES.get(record.data.format, "application/octet-stream"),
        filename=record.data.fileName or Path(record.file_path).name,
    )
