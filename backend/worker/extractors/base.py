from abc import ABC, abstractmethod
from typing import Any

from worker.config import settings


class PlatformExtractor(ABC):
    platform: str = "other"

    @abstractmethod
    def matches(self, host: str) -> bool:
        """Return True if this extractor handles the given lowercase hostname."""

    def build_options(self) -> dict[str, Any]:
        opts: dict[str, Any] = {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "simulate": True,
            "noplaylist": True,
            "ignore_no_formats_error": True,
            "js_runtimes": {"node": {}},
            "socket_timeout": 15,
            "retries": 3,
            "fragment_retries": 3,
            "extract_flat": False,
        }
        if settings.ytdlp_cookies_file:
            opts["cookiefile"] = settings.ytdlp_cookies_file
        elif settings.ytdlp_cookies_browser:
            opts["cookiesfrombrowser"] = (settings.ytdlp_cookies_browser,)
        if settings.ytdlp_proxy:
            opts["proxy"] = settings.ytdlp_proxy
        return opts
