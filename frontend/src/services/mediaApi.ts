import type {
  DownloadCreatedResult,
  ExtractMediaResult,
  FileInfoResult,
  MediaFormat,
  RemoteJobStatusResult,
} from '@/types/api';
import { apiRequest } from './apiClient';

export function extractMedia(url: string, signal?: AbortSignal): Promise<ExtractMediaResult> {
  return apiRequest<ExtractMediaResult>('/api/extract', {
    method: 'POST',
    body: JSON.stringify({ url }),
    signal,
  });
}

export function startRemoteDownload(
  url: string,
  format: MediaFormat,
  quality: string,
): Promise<DownloadCreatedResult> {
  return apiRequest<DownloadCreatedResult>('/api/download', {
    method: 'POST',
    body: JSON.stringify({ url, format, quality }),
  });
}

export function getRemoteDownloadStatus(jobId: string): Promise<RemoteJobStatusResult> {
  return apiRequest<RemoteJobStatusResult>(`/api/download/${encodeURIComponent(jobId)}`, {
    method: 'GET',
  });
}

export function cancelRemoteDownload(jobId: string): Promise<RemoteJobStatusResult> {
  return apiRequest<RemoteJobStatusResult>(`/api/download/${encodeURIComponent(jobId)}/cancel`, {
    method: 'POST',
  });
}

export function getRemoteFileInfo(jobId: string): Promise<FileInfoResult> {
  return apiRequest<FileInfoResult>(`/api/file/${encodeURIComponent(jobId)}`, {
    method: 'GET',
  });
}
