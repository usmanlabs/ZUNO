export interface MediaMetadata {
  title: string | null;
  artist: string | null;
  album: string | null;
  durationMs: number;
  artworkUri: string | null;
}

export interface DownloadResult {
  path: string;
  mimeType: string | null;
  bytes: number;
}

export interface DownloadProgressEvent {
  taskId: string;
  downloaded: number;
  total: number;
}

export interface ConvertProgressEvent {
  taskId: string;
  progress: number;
}
