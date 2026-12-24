from urllib.parse import urlparse

from worker.extractors.base import PlatformExtractor
from worker.extractors.generic import GenericExtractor
from worker.extractors.instagram import InstagramExtractor
from worker.extractors.youtube import YouTubeExtractor

_EXTRACTORS: tuple[PlatformExtractor, ...] = (
    YouTubeExtractor(),
    InstagramExtractor(),
)
_GENERIC = GenericExtractor()


def get_extractor(url: str) -> tuple[PlatformExtractor, str]:
    host = (urlparse(url).hostname or "").lower().rstrip(".")
    for extractor in _EXTRACTORS:
        if extractor.matches(host):
            return extractor, extractor.platform
    return _GENERIC, _GENERIC.detect_label(host)
