import { useCallback, useRef } from 'react';
import type { DownloadJob } from '@/types/download';
import { runDownloadPipeline } from '@/services/pipeline';
import { describeError, isCancelError } from '@/utils/errors';
import { useLibrary } from '@/context/LibraryContext';

type Updater = (id: string, patch: Partial<DownloadJob>) => void;

export function useDownloadQueue(updateJob: Updater) {
  const { addTrack, existingNames } = useLibrary();
  const queueRef = useRef<DownloadJob[]>([]);
  const runningRef = useRef(false);
  const cancelledRef = useRef(new Set<string>());

  const pump = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    while (queueRef.current.length > 0) {
      const job = queueRef.current.shift()!;
      if (cancelledRef.current.has(job.id)) continue;
      try {
        const track = await runDownloadPipeline(job, {
          existingNames: existingNames(),
          onStatus: (status, progress) =>
            updateJob(job.id, { status, ...(progress !== undefined ? { progress } : {}) }),
        });
        addTrack(track);
        updateJob(job.id, { status: 'completed', progress: 1, trackId: track.id });
      } catch (err) {
        const cancelled = isCancelError(err);
        if (!cancelled) {
          console.error('[PulseMP3] Download/convert error:', { id: job.id, label: job.label, source: job.source, bitrate: job.bitrate, err });
        }
        updateJob(job.id, {
          status: cancelled ? 'cancelled' : 'error',
          error: describeError(err),
        });
      }
    }
    runningRef.current = false;
  }, [addTrack, existingNames, updateJob]);

  const pushJob = useCallback((job: DownloadJob) => {
    queueRef.current.push(job);
    void pump();
  }, [pump]);

  const markCancelled = useCallback((id: string) => {
    cancelledRef.current.add(id);
    queueRef.current = queueRef.current.filter((j) => j.id !== id);
  }, []);

  return { pushJob, markCancelled };
}
