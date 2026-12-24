import type { NextFunction, Request, Response } from 'express';
import {
  cancelDownloadJob,
  createDownloadJob,
  getDownloadJob,
} from '../../../services/jobService';
import { parseCreateDownload, parseJobId } from '../utils/downloadValidation';
import { sendSuccess } from '../utils/response';

export async function handleCreateDownload(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = parseCreateDownload(req.body);
    const result = await createDownloadJob(input);
    sendSuccess(res, result, 202);
  } catch (err) {
    next(err);
  }
}

export async function handleGetDownload(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobId = parseJobId(req.params.id);
    const result = await getDownloadJob(jobId);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function handleCancelDownload(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobId = parseJobId(req.params.id);
    const result = await cancelDownloadJob(jobId);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
