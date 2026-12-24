import type { NextFunction, Request, Response } from 'express';
import { getDownloadFileInfo } from '../../../services/fileService';
import { parseJobId } from '../utils/downloadValidation';
import { sendSuccess } from '../utils/response';

export async function handleGetFileInfo(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobId = parseJobId(req.params.id);
    const result = await getDownloadFileInfo(jobId);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
