from fastapi import APIRouter, Depends, status

from worker.auth import verify_api_key
from worker.job_schemas import (
    DownloadCreatedData,
    DownloadCreatedResponse,
    DownloadJobRequest,
    JobStatusResponse,
)
from worker.services.job_manager import job_manager
from worker.utils.url_rules import ensure_single_media_url

router = APIRouter(prefix="/jobs", dependencies=[Depends(verify_api_key)])


@router.post("", response_model=DownloadCreatedResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_job(body: DownloadJobRequest) -> DownloadCreatedResponse:
    clean_url = body.url.strip()
    ensure_single_media_url(clean_url)
    job, reused = job_manager.start_job(clean_url, body.format, body.quality.strip().lower())
    return DownloadCreatedResponse(
        data=DownloadCreatedData(jobId=job.jobId, status=job.status, reused=reused)
    )


@router.get("/{job_id}", response_model=JobStatusResponse)
async def get_job_status(job_id: str) -> JobStatusResponse:
    return JobStatusResponse(data=job_manager.get_job(job_id))


@router.post("/{job_id}/cancel", response_model=JobStatusResponse)
async def cancel_job(job_id: str) -> JobStatusResponse:
    return JobStatusResponse(data=job_manager.cancel_job(job_id))
