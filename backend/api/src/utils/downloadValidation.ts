import { z } from 'zod';
import type { CreateDownloadInput } from '../../../services/jobService';
import { validateMediaUrl } from '../../../services/platformRules';
import { AppError } from './errors';

const MP3_QUALITIES = new Set(['128', '192', '320']);
const MP4_QUALITY_RE = /^\d{3,4}p$/;
const JOB_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

const createSchema = z.object({
  url: z.string({ required_error: 'URL is required.' }).trim().min(8).max(2048),
  format: z.enum(['mp3', 'mp4']),
  quality: z.string().trim().optional(),
});

export function parseCreateDownload(body: unknown): CreateDownloadInput {
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid download request.';
    throw new AppError(400, 'INVALID_REQUEST', message, false);
  }
  const checked = validateMediaUrl(parsed.data.url);
  if (!checked.ok) {
    throw new AppError(checked.status, checked.code, checked.reason, false);
  }
  const rawQuality = (parsed.data.quality ?? (parsed.data.format === 'mp3' ? '192' : '720p')).toLowerCase();
  if (parsed.data.format === 'mp3' && !MP3_QUALITIES.has(rawQuality)) {
    throw new AppError(400, 'INVALID_QUALITY', 'MP3 quality must be 128, 192, or 320.', false);
  }
  if (parsed.data.format === 'mp4') {
    const height = Number(rawQuality.slice(0, -1));
    if (!MP4_QUALITY_RE.test(rawQuality) || height < 144 || height > 2160) {
      throw new AppError(400, 'INVALID_QUALITY', 'MP4 quality must be between 144p and 2160p.', false);
    }
  }
  return { url: checked.url, format: parsed.data.format, quality: rawQuality };
}

export function parseJobId(rawId: string | undefined): string {
  const id = (rawId ?? '').trim();
  if (!JOB_ID_RE.test(id)) {
    throw new AppError(400, 'INVALID_JOB_ID', 'Invalid download job ID.', false);
  }
  return id;
}
