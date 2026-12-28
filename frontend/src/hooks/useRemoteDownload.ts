import { useCallback, useRef } from 'react';
import { useLibrary } from '@/context/LibraryContext';
import {
  cancelRemoteDownload,
  getRemoteFileInfo,
  startRemoteDownload,
} from '@/services/mediaApi';
import { saveRemoteMediaFile } from '@/services/remoteFileSaver';
import type { DownloadJob } from '@/types/download';
import { describeError, isCancelError } from '@/utils/errors';
import { mapRemoteStatus, pollUntilReady } from './remotePollHelper';

type Updater = (id: string, patch: Partial<DownloadJob>) => void;

export function useRemoteDownload(updateJob: Updater) {
  const { addTrack, existingNames } = useLibrary();
  const abortsRef = useRef<Map<string, AbortController>>(new Map());
  const activeRunnersRef = useRef<Set<string>>(new Set());

  const cancelRemote = useCallback((job: DownloadJob) => {
    abortsRef.current.get(job.id)?.abort();
    abortsRef.current.delete(job.id);
    if (job.remoteJobId) {
      void cancelRemoteDownload(job.remoteJobId).catch(() => {});
    }
  }, []);

  const runRemoteJob = useCallback(async (job: DownloadJob, resumeRemoteId?: string) => {
    if (job.source.kind !== 'url' || activeRunnersRef.current.has(job.id)) return;
    activeRunnersRef.current.add(job.id);
    const ctrl = new AbortController();
    abortsRef.current.set(job.id, ctrl);

    try {
      let remoteId = resumeRemoteId ?? job.remoteJobId ?? null;
      if (!remoteId) {
        const created = await startRemoteDownload(job.source.url, job.format, job.quality);
        remoteId = created.jobId;
        updateJob(job.id, { remoteJobId: remoteId, status: mapRemoteStatus(created.status) });
      }

      const ready = await pollUntilReady(remoteId, job, ctrl.signal, updateJob);
      if (!ready || ctrl.signal.aborted) return;

      updateJob(job.id, { status: 'saving', progress: 0.9 });
      const fileInfo = await getRemoteFileInfo(remoteId);
      const track = await saveRemoteMediaFile(job, fileInfo, existingNames(), ctrl.signal);
      addTrack(track);
      updateJob(job.id, { status: 'completed', progress: 1, trackId: track.id, error: null });
    } catch (err) {
      const cancelled = isCancelError(err) || ctrl.signal.aborted;
      if (!cancelled) {
        console.error('[PulseMP3] Queue download error:', {
          jobId: job.id,
          remoteJobId: job.remoteJobId,
          format: job.format,
          quality: job.quality,
          err,
        });
      }
      updateJob(job.id, {
        status: cancelled ? 'cancelled' : 'error',
        error: cancelled ? 'Cancelled by user.' : describeError(err),
      });
    } finally {
      abortsRef.current.delete(job.id);
      activeRunnersRef.current.delete(job.id);
    }
  }, [addTrack, existingNames, updateJob]);

  return { runRemoteJob, cancelRemote };
}
