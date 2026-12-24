from worker.extractors.base import PlatformExtractor

KNOWN_PLATFORMS: dict[str, tuple[str, ...]] = {
    "tiktok": ("tiktok.com",),
    "x": ("twitter.com", "x.com"),
    "facebook": ("facebook.com", "fb.watch"),
    "vimeo": ("vimeo.com",),
    "reddit": ("reddit.com", "redd.it"),
    "soundcloud": ("soundcloud.com",),
    "dailymotion": ("dailymotion.com", "dai.ly"),
}


class GenericExtractor(PlatformExtractor):
    platform = "other"

    def matches(self, _host: str) -> bool:
        return True

    def detect_label(self, host: str) -> str:
        for name, domains in KNOWN_PLATFORMS.items():
            if any(host == d or host.endswith(f".{d}") for d in domains):
                return name
        return "other"
