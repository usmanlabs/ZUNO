import { useCallback, useEffect, useRef, useState } from 'react';
import { extractMedia } from '@/services/mediaApi';
import type { ExtractMediaResult, MediaFormat } from '@/types/api';
import { describeError, isCancelError } from '@/utils/errors';
import { validateMediaUrl } from '@/utils/urlValidator';

export function useExtractMedia(
  setError: (e: string | null) => void,
  onExtracted?: (info: ExtractMediaResult) => void,
) {
  const [loading, setLoading] = useState(false);
  const [mediaInfo, setMediaInfo] = useState<ExtractMediaResult | null>(null);
  const [format, setFormat] = useState<MediaFormat>('mp3');
  const [quality, setQuality] = useState<string>('192');
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMediaInfo(null);
    setLoading(false);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  const fetchFormats = useCallback(async (rawUrl: string) => {
    const check = validateMediaUrl(rawUrl);
    if (!check.ok) {
      console.error('[PulseMP3] Extract URL invalid:', { rawUrl, reason: check.reason });
      setError(check.reason);
      return null;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    setMediaInfo(null);
    console.log('[PulseMP3] Fetching formats for:', check.url);

    try {
      const info = await extractMedia(check.url, ctrl.signal);
      if (ctrl.signal.aborted) return null;
      console.log('[PulseMP3] Formats fetched:', { platform: info.platform, title: info.title, qualities: info.videoQualities.map((q) => q.label) });
      setMediaInfo(info);
      const nextFmt: MediaFormat = info.supportsMp3 ? 'mp3' : 'mp4';
      setFormat(nextFmt);
      const defaultQ = nextFmt === 'mp3'
        ? String(info.audioBitrates.includes(192) ? 192 : (info.audioBitrates[0] ?? 192))
        : (info.videoQualities[info.videoQualities.length - 1]?.label ?? '720p');
      setQuality(defaultQ);
      onExtracted?.(info);
      return info;
    } catch (err) {
      if (!isCancelError(err)) {
        console.error('[PulseMP3] Fetch formats failed:', { url: check.url, err });
        setError(describeError(err));
      }
      return null;
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }, [onExtracted, setError]);

  const selectFormat = useCallback((next: MediaFormat) => {
    setFormat(next);
    if (!mediaInfo) return;
    if (next === 'mp3') {
      setQuality(String(mediaInfo.audioBitrates.includes(192) ? 192 : (mediaInfo.audioBitrates[0] ?? 192)));
    } else {
      const best = mediaInfo.videoQualities[mediaInfo.videoQualities.length - 1];
      setQuality(best?.label ?? '720p');
    }
  }, [mediaInfo]);

  return { loading, mediaInfo, format, quality, setQuality, selectFormat, fetchFormats, reset };
}
