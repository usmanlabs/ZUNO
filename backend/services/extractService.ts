import { EXTRACT_TIMEOUT_MS } from '../config/constants';
import { requestWorker } from './workerClient';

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

export function extractMedia(url: string): Promise<ExtractMediaResult> {
  return requestWorker<ExtractMediaResult>(
    '/extract',
    { method: 'POST', body: JSON.stringify({ url }) },
    EXTRACT_TIMEOUT_MS,
  );
}
