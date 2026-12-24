import type { NextFunction, Request, Response } from 'express';
import { extractMedia } from '../../../services/extractService';
import { sendSuccess } from '../utils/response';
import { parseExtractUrl } from '../utils/urlValidation';

export async function handleExtract(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const url = parseExtractUrl(req.body);
    const data = await extractMedia(url);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}
