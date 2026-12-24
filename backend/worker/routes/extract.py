from fastapi import APIRouter, Depends

from worker.auth import verify_api_key
from worker.schemas import ExtractRequest, ExtractResponse
from worker.services.extractor_service import extract_media_info

router = APIRouter()


@router.post("/extract", response_model=ExtractResponse, dependencies=[Depends(verify_api_key)])
async def post_extract(body: ExtractRequest) -> ExtractResponse:
    data = await extract_media_info(body.url.strip())
    return ExtractResponse(data=data)
