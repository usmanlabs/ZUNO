import { API_BASE_URL, API_TIMEOUT_MS } from '@/constants/config';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryable: boolean;

  constructor(code: string, message: string, status: number, retryable = false) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

interface Envelope<T> {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string; retryable?: boolean };
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = API_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  const fullUrl = `${API_BASE_URL}${path}`;
  try {
    response = await fetch(fullUrl, {
      ...init,
      headers,
      signal: init.signal ?? controller.signal,
    });
  } catch (err) {
    console.error('[PulseMP3] API network/abort error:', { fullUrl, err });
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('TIMEOUT', 'Connection timed out. Please try again.', 504, true);
    }
    throw new ApiError(
      'NETWORK_ERROR',
      'Cannot reach backend server. Check your internet or API URL.',
      0,
      true,
    );
  } finally {
    clearTimeout(timer);
  }

  const json = (await response.json().catch(() => null)) as Envelope<T> | null;
  if (!response.ok || !json?.ok || json.data === undefined) {
    console.error('[PulseMP3] API error response:', { fullUrl, status: response.status, error: json?.error });
    throw new ApiError(
      json?.error?.code ?? 'SERVER_ERROR',
      json?.error?.message ?? `Server returned ${response.status}.`,
      response.status,
      json?.error?.retryable ?? response.status >= 500,
    );
  }
  return json.data;
}
