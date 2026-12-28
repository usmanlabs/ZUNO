import { File } from 'expo-file-system';
import { Mp3Engine } from '../../modules/mp3-engine/src';
import type { Bitrate } from '@/constants/config';
import type { FileInfoResult } from '@/types/api';
import type { DownloadJob } from '@/types/download';
import type { Track } from '@/types/track';
import { isCancelError } from '@/utils/errors';
import { sanitizeBaseName } from '@/utils/filename';
import {
  ensureFreeSpace,
  makeFinalMediaFile,
  safeDeleteFile,
  uniqueFileName,
} from './mediaPaths';

export async function saveRemoteMediaFile(
  job: DownloadJob,
  fileInfo: FileInfoResult,
  existingNames: Set<string>,
  signal?: AbortSignal,
): Promise<Track> {
  const required = Math.max(fileInfo.sizeBytes + 5 * 1024 * 1024, 50 * 1024 * 1024);
  await ensureFreeSpace(required);

  const ext = job.format;
  const stem = sanitizeBaseName(fileInfo.fileName || job.label);
  const finalName = uniqueFileName(stem, existingNames, ext);
  const destFile = makeFinalMediaFile(finalName);

  try {
    if (Mp3Engine) {
      const localPath = decodeURIComponent(destFile.uri.replace(/^file:\/\//, ''));
      await Mp3Engine.downloadFile(job.id, fileInfo.downloadUrl, localPath);
    } else {
      await File.downloadFileAsync(fileInfo.downloadUrl, destFile, { idempotent: true, signal });
    }
    if (!destFile.exists || destFile.size <= 0) throw new Error('Downloaded file is empty or missing.');
    if (fileInfo.sizeBytes > 0 && destFile.size < fileInfo.sizeBytes * 0.9) {
      throw new Error('Downloaded file appears incomplete. Please retry.');
    }
    const srcMeta = job.source.kind === 'url' ? job.source : null;
    const title = srcMeta?.title || stem;
    const artist = srcMeta?.author || (srcMeta?.platform ? srcMeta.platform.toUpperCase() : 'Downloaded');
    const durationMs = Math.max(0, (srcMeta?.durationSec ?? 0) * 1000);

    let mediaStoreUri: string | null = null;
    if (Mp3Engine) {
      mediaStoreUri =
        job.format === 'mp3'
          ? await Mp3Engine.saveToMediaStore(destFile.uri, finalName, title, artist, durationMs)
          : await Mp3Engine.saveVideoToMediaStore(destFile.uri, finalName, title);
      if (!mediaStoreUri) console.warn('[PulseMP3] MediaStore save returned null:', { uri: destFile.uri, finalName });
    }

    const bitrateNum = Number(job.quality);
    const bitrateKbps: Bitrate = bitrateNum === 128 || bitrateNum === 320 ? bitrateNum : 192;

    return {
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      artist,
      album: null,
      format: job.format,
      quality: job.quality,
      fileName: finalName,
      fileUri: destFile.uri,
      mediaStoreUri,
      artworkUri: srcMeta?.thumbnail ?? null,
      durationMs,
      sizeBytes: destFile.size,
      bitrateKbps,
      sourceUrl: srcMeta?.url ?? null,
      fileMissing: false,
      addedAt: Date.now(),
    };
  } catch (err) {
    console.error('[PulseMP3] Save remote file failed:', { jobId: job.id, downloadUrl: fileInfo.downloadUrl, err });
    safeDeleteFile(destFile.uri);
    if (isCancelError(err) || signal?.aborted) {
      safeDeleteFile(`${destFile.uri}.part`);
      safeDeleteFile(`${destFile.uri}.part.meta`);
    }
    throw err;
  }
}
