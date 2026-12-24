from worker.extractors.base import PlatformExtractor

INSTAGRAM_HOSTS = ("instagram.com", "instagr.am")


class InstagramExtractor(PlatformExtractor):
    platform = "instagram"

    def matches(self, host: str) -> bool:
        return any(host == h or host.endswith(f".{h}") for h in INSTAGRAM_HOSTS)
