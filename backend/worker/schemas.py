from pydantic import BaseModel, Field


class ErrorBody(BaseModel):
    code: str
    message: str
    retryable: bool = False


class ErrorResponse(BaseModel):
    ok: bool = False
    error: ErrorBody


class HealthData(BaseModel):
    status: str
    version: str
    tempDirReady: bool


class HealthResponse(BaseModel):
    ok: bool = True
    data: HealthData


class ExtractRequest(BaseModel):
    url: str = Field(..., min_length=8, max_length=2048)


class VideoQualityOption(BaseModel):
    label: str
    height: int
    ext: str
    hasAudio: bool
    estimatedSizeBytes: int | None = None


class ExtractData(BaseModel):
    url: str
    platform: str
    title: str
    author: str | None = None
    thumbnail: str | None = None
    durationSec: int | None = None
    supportsMp3: bool
    supportsMp4: bool
    videoQualities: list[VideoQualityOption]
    audioBitrates: list[int]


class ExtractResponse(BaseModel):
    ok: bool = True
    data: ExtractData
