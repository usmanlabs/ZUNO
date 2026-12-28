import type { Bitrate } from '@/constants/config';
import type { MediaFormat } from './api';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  format?: MediaFormat;
  quality?: string;
  fileName: string;
  fileUri: string;
  mediaStoreUri: string | null;
  artworkUri: string | null;
  durationMs: number;
  sizeBytes: number;
  bitrateKbps: Bitrate;
  sourceUrl: string | null;
  fileMissing?: boolean;
  addedAt: number;
}

export type SortMode = 'recent' | 'title' | 'artist';
