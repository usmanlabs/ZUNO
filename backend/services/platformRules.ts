import { isIP } from 'net';

const YOUTUBE_COLLECTION_ERR =
  "Playlist and channel downloads aren't supported yet. Please paste a link to a single video instead.";

const PLATFORM_DOMAINS: Record<string, readonly string[]> = {
  youtube: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'],
  instagram: ['instagram.com', 'instagr.am'],
  tiktok: ['tiktok.com'],
  x: ['twitter.com', 'x.com'],
  facebook: ['facebook.com', 'fb.watch'],
  vimeo: ['vimeo.com'],
  reddit: ['reddit.com', 'redd.it'],
  soundcloud: ['soundcloud.com'],
  dailymotion: ['dailymotion.com', 'dai.ly'],
};

function isPrivateHost(host: string): boolean {
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    return true;
  }
  const ipVersion = isIP(host);
  if (ipVersion === 4) {
    return (
      host.startsWith('10.') ||
      host.startsWith('127.') ||
      host.startsWith('169.254.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host === '0.0.0.0'
    );
  }
  if (ipVersion === 6) {
    return host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80');
  }
  return false;
}

export function detectPlatform(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.+$/, '');
  for (const [platform, domains] of Object.entries(PLATFORM_DOMAINS)) {
    if (domains.some((d) => host === d || host.endsWith(`.${d}`))) {
      return platform;
    }
  }
  return 'other';
}

export function isYouTubeCollectionUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
  if (detectPlatform(host) !== 'youtube' || host === 'youtu.be' || host.endsWith('.youtu.be')) {
    return false;
  }
  const path = parsed.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/playlist' || path.startsWith('/channel/') || path === '/channel') return true;
  if (path.startsWith('/c/') || path.startsWith('/user/') || path.startsWith('/browse/') || path.startsWith('/feed/')) return true;
  if (path === '/watch' && !parsed.searchParams.get('v') && parsed.searchParams.has('list')) return true;
  if (path.startsWith('/@')) {
    return !/^\/@[^/]+\/live$/.test(path);
  }
  return false;
}

export function validateMediaUrl(rawUrl: string):
  | { ok: true; url: string; platform: string }
  | { ok: false; status: number; code: string; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, status: 400, code: 'INVALID_URL', reason: 'Please enter a valid URL.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, status: 400, code: 'INVALID_URL', reason: 'Only HTTP and HTTPS URLs are supported.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (isPrivateHost(host)) {
    return { ok: false, status: 400, code: 'INVALID_URL', reason: 'Local and private network URLs are not allowed.' };
  }
  if (!parsed.hostname || (!parsed.hostname.includes('.') && isIP(parsed.hostname) === 0)) {
    return { ok: false, status: 400, code: 'INVALID_URL', reason: 'Please enter a complete web URL.' };
  }
  if (isYouTubeCollectionUrl(parsed)) {
    return { ok: false, status: 422, code: 'UNSUPPORTED_URL', reason: YOUTUBE_COLLECTION_ERR };
  }
  return { ok: true, url: parsed.toString(), platform: detectPlatform(parsed.hostname) };
}
