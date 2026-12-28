const YOUTUBE_COLLECTION_ERR =
  "Playlist and channel downloads aren't supported yet. Please paste a link to a single video instead.";

const PLATFORM_HOSTS: Record<string, readonly string[]> = {
  youtube: ['youtube.com', 'youtu.be', 'music.youtube.com', 'youtube-nocookie.com'],
  instagram: ['instagram.com', 'instagr.am'],
  tiktok: ['tiktok.com'],
  x: ['twitter.com', 'x.com'],
  facebook: ['facebook.com', 'fb.watch'],
  vimeo: ['vimeo.com'],
  reddit: ['reddit.com', 'redd.it'],
  soundcloud: ['soundcloud.com'],
};

export type UrlValidation =
  | { ok: true; url: string; platform: string }
  | { ok: false; reason: string };

export function detectPlatformFromHost(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.+$/, '');
  for (const [platform, domains] of Object.entries(PLATFORM_HOSTS)) {
    if (domains.some((d) => host === d || host.endsWith(`.${d}`))) {
      return platform;
    }
  }
  return 'other';
}

function isPrivateHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('169.254.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

function isYouTubeCollectionUrl(parsed: URL, host: string): boolean {
  if (detectPlatformFromHost(host) !== 'youtube' || host === 'youtu.be' || host.endsWith('.youtu.be')) {
    return false;
  }
  const path = parsed.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/playlist' || path === '/channel' || path.startsWith('/channel/') || path.startsWith('/c/') || path.startsWith('/user/') || path.startsWith('/browse/') || path.startsWith('/feed/')) {
    return true;
  }
  if (path === '/watch' && !parsed.searchParams.get('v') && parsed.searchParams.has('list')) return true;
  if (path.startsWith('/@')) return !/^\/@[^/]+\/live$/.test(path);
  return false;
}

export function validateMediaUrl(input: string): UrlValidation {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, reason: 'Paste a media URL first.' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Enter a valid URL starting with https:// or http://.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Only http:// and https:// URLs are supported.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (isPrivateHost(host)) {
    return { ok: false, reason: 'Local and private network URLs are not allowed.' };
  }
  if (isYouTubeCollectionUrl(parsed, host)) {
    return { ok: false, reason: YOUTUBE_COLLECTION_ERR };
  }
  return { ok: true, url: parsed.toString(), platform: detectPlatformFromHost(host) };
}
