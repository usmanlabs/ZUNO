import { useEffect } from 'react';
import { Mp3Engine } from '../../modules/mp3-engine/src';
import type { DownloadJob } from '@/types/download';

type Updater = (id: string, patch: Partial<DownloadJob>) => void;

export function useDownloadEvents(updateJob: Updater): void {
  useEffect(() => {
    if (!Mp3Engine) return;
    const dlSub = Mp3Engine.addListener('onDownloadProgress', (e) => {
      const progress = e.total > 0 ? Math.min(1, e.downloaded / e.total) : 0;
      updateJob(e.taskId, {
        status: 'downloading',
        progress,
        bytesDownloaded: e.downloaded,
        bytesTotal: e.total,
      });
    });
    const cvSub = Mp3Engine.addListener('onConvertProgress', (e) => {
      updateJob(e.taskId, { status: 'converting', progress: e.progress });
    });
    return () => {
      dlSub.remove();
      cvSub.remove();
    };
  }, [updateJob]);
}
