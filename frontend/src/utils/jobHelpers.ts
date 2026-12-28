import type { Bitrate } from '@/constants/config';
import type { MediaFormat } from '@/types/api';
import type { DownloadJob, JobSource, JobStatus } from '@/types/download';

const ACTIVE_STATUSES: JobStatus[] = ['queued', 'downloading', 'probing', 'converting', 'saving'];

export function isJobActive(status: JobStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}

export function createDownloadJob(
  source: JobSource,
  label: string,
  bitrate: Bitrate,
  format: MediaFormat = 'mp3',
  quality?: string,
): DownloadJob {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    label,
    source,
    format,
    quality: quality ?? String(bitrate),
    bitrate,
    status: 'queued',
    progress: 0,
    bytesDownloaded: 0,
    bytesTotal: 0,
    remoteJobId: null,
    etaSec: null,
    error: null,
    trackId: null,
    createdAt: Date.now(),
  };
}

export function jobStatusLabel(status: JobStatus): string {
  switch (status) {
    case 'queued': return 'Waiting in queue…';
    case 'downloading': return 'Downloading…';
    case 'probing': return 'Reading metadata…';
    case 'converting': return 'Processing media…';
    case 'saving': return 'Saving to device…';
    case 'completed': return 'Saved to library';
    case 'cancelled': return 'Cancelled';
    case 'error': return 'Failed';
  }
}
