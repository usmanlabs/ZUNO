from fastapi import APIRouter, Depends

from worker.auth import verify_api_key
from worker.config import settings
from worker.schemas import HealthData, HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse, dependencies=[Depends(verify_api_key)])
async def get_health() -> HealthResponse:
    temp_ready = settings.temp_dir.exists() and settings.temp_dir.is_dir()
    return HealthResponse(
        data=HealthData(
            status="ok" if temp_ready else "degraded",
            version=settings.version,
            tempDirReady=temp_ready,
        )
    )
