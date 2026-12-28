import { File } from 'expo-file-system';
import type { MediaMetadata } from '../../modules/mp3-engine/src';
import type { DownloadJob } from '@/types/download';
import type { Track } from '@/types/track';
import { buildMp3FileName, extractNameFromUrl, splitArtistTitle } from '@/utils/filename';
import { uniqueFileName } from './mediaPaths';

export function resolveMetadata(job: DownloadJob, meta: MediaMetadata, existingNames: Set<string>) {
  const fallbackRaw = job.source.kind === 'url' ? extractNameFromUrl(job.source.url) : job.source.name;
  const guessed = splitArtistTitle(fallbackRaw);
  const title = meta.title?.trim() || guessed.title;
  const artist = meta.artist?.trim() || guessed.artist;
  const fileName = uniqueFileName(buildMp3FileName(title), existingNames);
  return { title, artist, fileName };
}

export function buildTrackRecord(
  job: DownloadJob,
  meta: MediaMetadata,
  title: string,
  artist: string,
  fileName: string,
  fileUri: string,
  mediaStoreUri: string | null
): Track {
  const info = new File(fileUri);
  return {
    id: job.id,
    title,
    artist,
    album: meta.album,
    fileName,
    fileUri,
    mediaStoreUri,
    artworkUri: meta.artworkUri,
    durationMs: meta.durationMs,
    sizeBytes: info.exists ? info.size ?? 0 : 0,
    bitrateKbps: job.bitrate,
    sourceUrl: job.source.kind === 'url' ? job.source.url : null,
    addedAt: Date.now(),
  };
}
