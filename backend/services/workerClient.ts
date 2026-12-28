import { AppError } from '../api/src/utils/errors';
import { HEALTH_CHECK_TIMEOUT_MS, WORKER_KEY_HEADER } from '../config/constants';
import { env } from '../config/env';

export interface WorkerHealthData {
  status: string;
  version: string;
  tempDirReady: boolean;
}

export async function requestWorker<T>(
  routePath: string,
  options: RequestInit = {},
  timeoutMs = env.REQUEST_TIMEOUT_MS,
): Promise<T> {
  const url = `${env.WORKER_BASE_URL}${routePath}`;
  const headers = new Headers(options.headers);
  headers.set(WORKER_KEY_HEADER, env.WORKER_API_KEY);
  if (options.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    console.error('[Worker] Connection failure:', err);
    const code = isTimeout ? 'WORKER_TIMEOUT' : 'WORKER_UNREACHABLE';
    const msg = isTimeout ? 'Worker request timed out.' : 'Python worker is unreachable.';
    throw new AppError(503, code, msg, true);
  }

  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; data?: T; error?: { code: string; message: string; retryable?: boolean } }
    | null;

  if (!response.ok || !payload?.ok) {
    throw new AppError(
      response.status || 502,
      payload?.error?.code ?? 'WORKER_ERROR',
      payload?.error?.message ?? 'Unexpected response from worker.',
      payload?.error?.retryable ?? response.status >= 500,
    );
  }
  return payload.data as T;
}

export function checkWorkerHealth(): Promise<WorkerHealthData> {
  return requestWorker<WorkerHealthData>('/health', { method: 'GET' }, HEALTH_CHECK_TIMEOUT_MS);
}
