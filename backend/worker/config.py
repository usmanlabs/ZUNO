from dataclasses import dataclass
from pathlib import Path
import os

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


@dataclass(frozen=True)
class Settings:
    host: str
    port: int
    api_key: str
    temp_dir: Path
    file_ttl_minutes: int
    max_concurrent_jobs: int
    max_duration_seconds: int
    max_file_size_mb: int
    public_worker_url: str
    signing_secret: str
    ytdlp_cookies_file: str
    ytdlp_cookies_browser: str
    ytdlp_proxy: str
    version: str = "1.0.0"


def load_settings() -> Settings:
    return Settings(
        host=os.getenv("WORKER_HOST", "0.0.0.0"),
        port=int(os.getenv("WORKER_PORT", "8000")),
        api_key=os.getenv("WORKER_API_KEY", "dev-local-secret"),
        temp_dir=Path(os.getenv("TEMP_DIR", "./tmp_media")).resolve(),
        file_ttl_minutes=int(os.getenv("FILE_TTL_MINUTES", "30")),
        max_concurrent_jobs=int(os.getenv("MAX_CONCURRENT_JOBS", "2")),
        max_duration_seconds=int(os.getenv("MAX_DURATION_SECONDS", "3600")),
        max_file_size_mb=int(os.getenv("MAX_FILE_SIZE_MB", "500")),
        public_worker_url=os.getenv("PUBLIC_WORKER_URL", "http://127.0.0.1:8000").rstrip("/"),
        signing_secret=os.getenv("SIGNING_SECRET", "dev-signing-secret"),
        ytdlp_cookies_file=os.getenv("YTDLP_COOKIES_FILE", ""),
        ytdlp_cookies_browser=os.getenv("YTDLP_COOKIES_FROM_BROWSER", ""),
        ytdlp_proxy=os.getenv("YTDLP_PROXY", ""),
    )


settings = load_settings()
