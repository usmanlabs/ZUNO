import { requestWorker } from './workerClient';

export type MediaFormat = 'mp3' | 'mp4';

export type JobStatus =
  | 'queued'
  | 'downloading'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface CreateDownloadInput {
  url: string;
  format: MediaFormat;
  quality: string;
}

export interface DownloadCreatedResult {
  jobId: string;
  status: JobStatus;
  reused: boolean;
}

export interface JobStatusResult {
  jobId: string;
  url: string;
  platform: string;
  format: MediaFormat;
  quality: string;
  status: JobStatus;
  progress: number;
  title: string | null;
  downloadedBytes: number;
  totalBytes: number | null;
  speed: number | null;
  etaSec: number | null;
  fileName: string | null;
  fileReady: boolean;
  error: { code: string; message: string; retryable: boolean } | null;
  createdAt: string;
  updatedAt: string;
}

export function createDownloadJob(input: CreateDownloadInput): Promise<DownloadCreatedResult> {
  return requestWorker<DownloadCreatedResult>('/jobs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getDownloadJob(jobId: string): Promise<JobStatusResult> {
  return requestWorker<JobStatusResult>(`/jobs/${encodeURIComponent(jobId)}`, {
    method: 'GET',
  });
}

export function cancelDownloadJob(jobId: string): Promise<JobStatusResult> {
  return requestWorker<JobStatusResult>(`/jobs/${encodeURIComponent(jobId)}/cancel`, {
    method: 'POST',
  });
}
