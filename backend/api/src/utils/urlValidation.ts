import { z } from 'zod';
import { validateMediaUrl } from '../../../services/platformRules';
import { AppError } from './errors';

const extractBodySchema = z.object({
  url: z
    .string({ required_error: 'URL is required.' })
    .trim()
    .min(8, 'Please enter a valid URL.')
    .max(2048, 'URL is too long.'),
});

export function parseExtractUrl(body: unknown): string {
  const parsed = extractBodySchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body.';
    throw new AppError(400, 'INVALID_REQUEST', message, false);
  }
  const checked = validateMediaUrl(parsed.data.url);
  if (!checked.ok) {
    throw new AppError(checked.status, checked.code, checked.reason, false);
  }
  return checked.url;
}
