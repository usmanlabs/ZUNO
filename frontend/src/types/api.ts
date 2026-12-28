export type MediaFormat = 'mp3' | 'mp4';

export interface VideoQualityOption {
  label: string;
  height: number;
  ext: string;
  hasAudio: boolean;
  estimatedSizeBytes: number | null;
}

export interface ExtractMediaResult {
  url: string;
  platform: string;
  title: string;
  author: string | null;
  thumbnail: string | null;
  durationSec: number | null;
  supportsMp3: boolean;
  supportsMp4: boolean;
  videoQualities: VideoQualityOption[];
  audioBitrates: number[];
}

export type RemoteJobStatus =
  | 'queued'
  | 'downloading'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface DownloadCreatedResult {
  jobId: string;
  status: RemoteJobStatus;
  reused: boolean;
}

export interface RemoteJobStatusResult {
  jobId: string;
  url: string;
  platform: string;
  format: MediaFormat;
  quality: string;
  status: RemoteJobStatus;
  progress: number;
  title: string | null;
  downloadedBytes: number;
  totalBytes: number | null;
  speed: number | null;
  etaSec: number | null;
  fileName: string | null;
  fileReady: boolean;
  expiresAt?: string | null;
  error: { code: string; message: string; retryable: boolean } | null;
}

export interface FileInfoResult {
  jobId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  expiresAt: string;
  downloadUrl: string;
}
