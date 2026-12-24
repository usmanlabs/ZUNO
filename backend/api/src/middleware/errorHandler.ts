import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, {
    code: 'NOT_FOUND',
    message: 'Route not found.',
    retryable: false,
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    sendError(res, 400, {
      code: 'INVALID_JSON',
      message: 'Request body must be valid JSON.',
      retryable: false,
    });
    return;
  }
  if (err instanceof AppError) {
    sendError(res, err.statusCode, {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
    });
    return;
  }

  console.error('[API] Unhandled error:', err);
  sendError(res, 500, {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred.',
    retryable: true,
  });
}
