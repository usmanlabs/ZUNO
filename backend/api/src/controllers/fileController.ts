import { Readable } from 'stream';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../../../config/env';
import { getDownloadFileInfo } from '../../../services/fileService';
import { parseJobId } from '../utils/downloadValidation';
import { sendSuccess } from '../utils/response';

const FORWARD_HEADERS = ['accept-ranges', 'content-range', 'content-length', 'etag', 'last-modified'];

export async function handleGetFileInfo(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobId = parseJobId(req.params.id);
    const result = await getDownloadFileInfo(jobId);
    if (env.NODE_ENV === 'development') {
      const host = req.get('host');
      if (host) {
        result.downloadUrl = `${req.protocol}://${host}/api/file/${encodeURIComponent(jobId)}/stream`;
      }
    }
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function handleStreamFile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const jobId = parseJobId(req.params.id);
    const info = await getDownloadFileInfo(jobId);
    const parsed = new URL(info.downloadUrl);
    const internalUrl = `${env.WORKER_BASE_URL}${parsed.pathname}${parsed.search}`;

    const reqHeaders: Record<string, string> = {};
    if (typeof req.headers.range === 'string') reqHeaders.Range = req.headers.range;
    if (typeof req.headers['if-range'] === 'string') reqHeaders['If-Range'] = req.headers['if-range'];

    const upstream = await fetch(internalUrl, { headers: reqHeaders });
    if (upstream.status === 416) {
      const cr = upstream.headers.get('content-range');
      if (cr) res.setHeader('Content-Range', cr);
      res.status(416).end();
      return;
    }
    if (!upstream.ok || !upstream.body) {
      res.status(upstream.status || 502).json({
        ok: false,
        error: { code: 'FILE_STREAM_ERROR', message: 'Failed to stream file from worker.', retryable: true },
      });
      return;
    }

    res.status(upstream.status);
    res.setHeader('Content-Type', info.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${info.fileName.replace(/"/g, '')}"`);
    for (const key of FORWARD_HEADERS) {
      const val = upstream.headers.get(key);
      if (val) res.setHeader(key, val);
    }
    Readable.fromWeb(upstream.body as never).pipe(res);
  } catch (err) {
    next(err);
  }
}
