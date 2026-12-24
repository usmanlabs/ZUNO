import { requestWorker } from './workerClient';

export interface FileInfoResult {
  jobId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  expiresAt: string;
  downloadUrl: string;
}

export function getDownloadFileInfo(jobId: string): Promise<FileInfoResult> {
  return requestWorker<FileInfoResult>(`/jobs/${encodeURIComponent(jobId)}/file`, {
    method: 'GET',
  });
}
