import type { Bitrate } from '@/constants/config';
import type { MediaFormat } from './api';

export type JobStatus =
  | 'queued'
  | 'downloading'
  | 'probing'
  | 'converting'
  | 'saving'
  | 'completed'
  | 'cancelled'
  | 'error';

export type JobSource =
  | {
      kind: 'url';
      url: string;
      platform?: string;
      title?: string;
      author?: string | null;
      thumbnail?: string | null;
      durationSec?: number | null;
    }
  | { kind: 'local'; uri: string; name: string; mimeType?: string };

export interface DownloadJob {
  id: string;
  label: string;
  source: JobSource;
  format: MediaFormat;
  quality: string;
  bitrate: Bitrate;
  status: JobStatus;
  progress: number;
  bytesDownloaded: number;
  bytesTotal: number;
  remoteJobId?: string | null;
  etaSec?: number | null;
  error: string | null;
  trackId: string | null;
  createdAt: number;
}
