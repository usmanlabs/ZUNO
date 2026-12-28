import { POLL_INTERVAL_MS } from '@/constants/config';
import { ApiError } from '@/services/apiClient';
import { getRemoteDownloadStatus } from '@/services/mediaApi';
import type { RemoteJobStatus, RemoteJobStatusResult } from '@/types/api';
import type { DownloadJob, JobStatus } from '@/types/download';
import { mapErrorCode } from '@/utils/errors';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function mapRemoteStatus(s: RemoteJobStatus): JobStatus {
  if (s === 'processing') return 'converting';
  if (s === 'failed' || s === 'expired') return 'error';
  if (s === 'completed') return 'saving';
  return s;
}

export async function pollUntilReady(
  remoteId: string,
  job: DownloadJob,
  signal: AbortSignal,
  updateJob: (id: string, patch: Partial<DownloadJob>) => void,
): Promise<RemoteJobStatusResult | null> {
  let netRetries = 0;
  while (!signal.aborted) {
    try {
      const st = await getRemoteDownloadStatus(remoteId);
      netRetries = 0;
      if (st.status === 'cancelled') {
        updateJob(job.id, { status: 'cancelled', error: 'Cancelled by user.' });
        return null;
      }
      if (st.status === 'failed' || st.status === 'expired') {
        const msg = st.error ? mapErrorCode(st.error.code, st.error.message) : 'Download failed or expired.';
        console.error('[PulseMP3] Remote job failed/expired:', { remoteId, status: st.status, error: st.error });
        updateJob(job.id, { status: 'error', error: msg });
        return null;
      }
      updateJob(job.id, {
        status: mapRemoteStatus(st.status),
        progress: Math.min(0.88, (st.progress / 100) * 0.88),
        bytesDownloaded: st.downloadedBytes,
        bytesTotal: st.totalBytes ?? 0,
        etaSec: st.etaSec,
        label: st.title || job.label,
      });
      if (st.status === 'completed' && st.fileReady) return st;
    } catch (err) {
      if (err instanceof ApiError && !err.retryable) throw err;
      netRetries += 1;
      if (netRetries > 4) throw err;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  return null;
}
