from typing import Any

from worker.extractors.base import PlatformExtractor

YOUTUBE_HOSTS = ("youtube.com", "youtu.be")


class YouTubeExtractor(PlatformExtractor):
    platform = "youtube"

    def matches(self, host: str) -> bool:
        return any(host == h or host.endswith(f".{h}") for h in YOUTUBE_HOSTS)

    def build_options(self) -> dict[str, Any]:
        opts = super().build_options()
        opts["geo_bypass"] = True
        opts["remote_components"] = ["ejs:github"]
        return opts
