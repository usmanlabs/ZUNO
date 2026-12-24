from typing import Literal

from pydantic import BaseModel, Field

JobStatus = Literal[
    "queued",
    "downloading",
    "processing",
    "completed",
    "failed",
    "cancelled",
    "expired",
]

MediaFormat = Literal["mp3", "mp4"]


class JobError(BaseModel):
    code: str
    message: str
    retryable: bool = False


class DownloadJobRequest(BaseModel):
    url: str = Field(..., min_length=8, max_length=2048)
    format: MediaFormat
    quality: str = Field(..., min_length=2, max_length=10)


class DownloadCreatedData(BaseModel):
    jobId: str
    status: JobStatus
    reused: bool


class DownloadCreatedResponse(BaseModel):
    ok: bool = True
    data: DownloadCreatedData


class JobStatusData(BaseModel):
    jobId: str
    url: str
    platform: str
    format: MediaFormat
    quality: str
    status: JobStatus
    progress: float = 0.0
    title: str | None = None
    downloadedBytes: int = 0
    totalBytes: int | None = None
    speed: float | None = None
    etaSec: int | None = None
    fileName: str | None = None
    fileReady: bool = False
    expiresAt: str | None = None
    error: JobError | None = None
    createdAt: str
    updatedAt: str


class JobStatusResponse(BaseModel):
    ok: bool = True
    data: JobStatusData


class FileInfoData(BaseModel):
    jobId: str
    fileName: str
    mimeType: str
    sizeBytes: int
    expiresAt: str
    downloadUrl: str


class FileInfoResponse(BaseModel):
    ok: bool = True
    data: FileInfoData
