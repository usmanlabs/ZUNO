import asyncio
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse

from worker.config import settings
from worker.routes.extract import router as extract_router
from worker.routes.files import router as files_router
from worker.routes.health import router as health_router
from worker.routes.jobs import router as jobs_router
from worker.services.cleanup import run_cleanup_loop
from worker.services.job_manager import job_manager


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    settings.temp_dir.mkdir(parents=True, exist_ok=True)
    cleanup_task = asyncio.create_task(run_cleanup_loop())
    yield
    cleanup_task.cancel()
    job_manager.shutdown()


app = FastAPI(title="Media Downloader Worker", version=settings.version, lifespan=lifespan)


@app.exception_handler(HTTPException)
async def http_exception_handler(_req: Request, exc: HTTPException) -> JSONResponse:
    if isinstance(exc.detail, dict) and "code" in exc.detail:
        error = exc.detail
    else:
        error = {"code": "HTTP_ERROR", "message": str(exc.detail), "retryable": exc.status_code >= 500}
    return JSONResponse(status_code=exc.status_code, content={"ok": False, "error": error})


@app.exception_handler(Exception)
async def unhandled_exception_handler(_req: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "ok": False,
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "Unexpected worker error.",
                "retryable": True,
            },
        },
    )


app.include_router(health_router)
app.include_router(extract_router)
app.include_router(jobs_router)
app.include_router(files_router)
