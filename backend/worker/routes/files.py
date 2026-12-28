from datetime import datetime, timezone
from email.utils import formatdate
import hashlib
from pathlib import Path

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.responses import Response, StreamingResponse

from worker.auth import verify_api_key
from worker.config import settings
from worker.job_schemas import FileInfoData, FileInfoResponse
from worker.services.job_store import job_store
from worker.utils.errors import make_http_error
from worker.utils.filenames import cleanup_job_dir
from worker.utils.signing import parse_iso_epoch, sign_file_token, verify_file_token

router = APIRouter()
MIME_TYPES = {"mp3": "audio/mpeg", "mp4": "video/mp4"}
CHUNK_SIZE = 64 * 1024


def _file_validators(path: Path) -> tuple[str, str, int]:
    st = path.stat()
    etag = f'"{hashlib.sha1(f"{path.name}:{st.st_size}:{st.st_mtime_ns}".encode()).hexdigest()[:20]}"'
    last_mod = formatdate(st.st_mtime, usegmt=True)
    return etag, last_mod, st.st_size


def _parse_range(range_hdr: str, total: int) -> tuple[int, int] | None:
    if not range_hdr.startswith("bytes="):
        return None
    spec = range_hdr[6:].split(",")[0].strip()
    if "-" not in spec:
        return None
    start_s, end_s = spec.split("-", 1)
    if not start_s:
        suffix = int(end_s) if end_s.isdigit() else 0
        if suffix <= 0:
            return None
        return max(0, total - suffix), total - 1
    if not start_s.isdigit():
        return None
    start = int(start_s)
    end = int(end_s) if end_s.isdigit() else total - 1
    if start >= total or start > end:
        return None
    return start, min(end, total - 1)


def _iter_range(path: Path, start: int, length: int):
    with path.open("rb") as f:
        f.seek(start)
        remaining = length
        while remaining > 0:
            chunk = f.read(min(CHUNK_SIZE, remaining))
            if not chunk:
                break
            remaining -= len(chunk)
            yield chunk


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
async def download_signed_file(
    job_id: str,
    request: Request,
    expires: int = Query(...),
    sig: str = Query(...),
    range_header: str | None = Header(default=None, alias="Range"),
) -> Response:
    if not verify_file_token(job_id, expires, sig):
        raise make_http_error(403, "INVALID_OR_EXPIRED_LINK", "Download link is invalid or expired.")
    record = job_store.get(job_id)
    if record is None or not record.file_path or not Path(record.file_path).exists():
        raise make_http_error(410, "FILE_EXPIRED", "File is no longer available.")

    path = Path(record.file_path)
    etag, last_mod, total = _file_validators(path)
    media_type = MIME_TYPES.get(record.data.format, "application/octet-stream")
    filename = (record.data.fileName or path.name).replace('"', "")
    base_headers = {
        "Accept-Ranges": "bytes",
        "ETag": etag,
        "Last-Modified": last_mod,
        "Content-Disposition": f'attachment; filename="{filename}"',
    }

    if range_header and total > 0:
        if_range = request.headers.get("if-range")
        if if_range and if_range not in (etag, last_mod):
            range_header = None
        else:
            parsed = _parse_range(range_header, total)
            if parsed is None:
                return Response(status_code=416, headers={**base_headers, "Content-Range": f"bytes */{total}"})
            start, end = parsed
            length = end - start + 1
            return StreamingResponse(
                _iter_range(path, start, length),
                status_code=206,
                media_type=media_type,
                headers={**base_headers, "Content-Range": f"bytes {start}-{end}/{total}", "Content-Length": str(length)},
            )

    return StreamingResponse(
        _iter_range(path, 0, total),
        status_code=200,
        media_type=media_type,
        headers={**base_headers, "Content-Length": str(total)},
    )
