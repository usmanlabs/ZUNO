import type { Response } from 'express';

export interface ApiErrorBody {
  code: string;
  message: string;
  retryable: boolean;
}

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  res.status(statusCode).json({ ok: true, data });
}

export function sendError(res: Response, statusCode: number, error: ApiErrorBody): void {
  res.status(statusCode).json({ ok: false, error });
}
