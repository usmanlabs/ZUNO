import { File } from 'expo-file-system';
import { Mp3Engine } from '../../modules/mp3-engine/src';
import type { DownloadJob, JobStatus } from '@/types/download';
import type { Track } from '@/types/track';
import { ensureFreeSpace, makeFinalMp3File, makeTempFile, safeDeleteFile } from './mediaPaths';
import { buildTrackRecord, resolveMetadata } from './trackBuilder';

export interface PipelineCallbacks {
  onStatus: (status: JobStatus, progress?: number) => void;
  existingNames: Set<string>;
}

export async function runDownloadPipeline(job: DownloadJob, cb: PipelineCallbacks): Promise<Track> {
  if (!Mp3Engine) {
    const err = new Error('Native MP3 engine requires the Android APK build (not Expo Go).');
    console.error('[PulseMP3] Native engine missing:', { jobId: job.id, source: job.source });
    throw err;
  }
  await ensureFreeSpace();
  const tempExt = job.source.kind === 'url' ? 'src' : (job.source.name.split('.').pop() || 'src');
  const tempInput = makeTempFile(`${job.id}_in`, tempExt);
  let finalFile: File | null = null;

  try {
    if (job.source.kind === 'url') {
      cb.onStatus('downloading', 0);
      await Mp3Engine.downloadFile(job.id, job.source.url, tempInput.uri);
    } else {
      cb.onStatus('downloading', 0.5);
      new File(job.source.uri).copy(tempInput);
    }

    cb.onStatus('probing', 0.05);
    const meta = await Mp3Engine.extractMetadata(tempInput.uri, job.id);
    const { title, artist, fileName } = resolveMetadata(job, meta, cb.existingNames);
    finalFile = makeFinalMp3File(fileName);

    cb.onStatus('converting', 0);
    await Mp3Engine.convertToMp3(job.id, tempInput.uri, finalFile.uri, job.bitrate, meta.durationMs, title, artist);

    cb.onStatus('saving', 0.95);
    const mediaStoreUri = await Mp3Engine.saveToMediaStore(finalFile.uri, fileName, title, artist, meta.durationMs);
    return buildTrackRecord(job, meta, title, artist, fileName, finalFile.uri, mediaStoreUri);
  } catch (err) {
    console.error('[PulseMP3] Pipeline stage failed:', { jobId: job.id, source: job.source, err });
    if (finalFile) safeDeleteFile(finalFile.uri);
    throw err;
  } finally {
    safeDeleteFile(tempInput.uri);
  }
}
