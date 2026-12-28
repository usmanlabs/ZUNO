export function sanitizeBaseName(raw: string): string {
  const cleaned = raw
    .replace(/\.[^/.]+$/, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || `track-${Date.now()}`).slice(0, 80);
}

export function extractNameFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const segment = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    return sanitizeBaseName(decodeURIComponent(segment));
  } catch {
    return `audio-${Date.now()}`;
  }
}

export function buildMp3FileName(title: string, suffix?: string): string {
  const base = sanitizeBaseName(title);
  return suffix ? `${base} (${suffix}).mp3` : `${base}.mp3`;
}

export function splitArtistTitle(rawName: string): { title: string; artist: string } {
  const base = sanitizeBaseName(rawName);
  const idx = base.indexOf(' - ');
  if (idx > 1 && idx < base.length - 4) {
    return { artist: base.slice(0, idx).trim(), title: base.slice(idx + 3).trim() };
  }
  return { title: base, artist: 'Unknown Artist' };
}
