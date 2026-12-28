const PLATFORM_HOSTS: Record<string, readonly string[]> = {
  youtube: ['youtube.com', 'youtu.be', 'music.youtube.com'],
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
  if (host === 'localhost' || host.startsWith('127.') || host.startsWith('192.168.') || host.startsWith('10.')) {
    return { ok: false, reason: 'Local and private network URLs are not allowed.' };
  }

  return { ok: true, url: parsed.toString(), platform: detectPlatformFromHost(host) };
}
