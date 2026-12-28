import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Mp3Engine } from '../../modules/mp3-engine/src';
import type { Bitrate } from '@/constants/config';
import { useDownloadEvents } from '@/hooks/useDownloadEvents';
import { useDownloadQueue } from '@/hooks/useDownloadQueue';
import { useRemoteDownload } from '@/hooks/useRemoteDownload';
import { loadPersistedJobs, savePersistedJobs } from '@/services/storage';
import type { MediaFormat } from '@/types/api';
import type { DownloadJob, JobSource } from '@/types/download';
import { createDownloadJob, isJobActive } from '@/utils/jobHelpers';

interface DownloadsCtx {
  jobs: DownloadJob[];
  enqueue: (source: JobSource, label: string, bitrate: Bitrate, format?: MediaFormat, quality?: string) => void;
  cancelJob: (id: string) => void;
  retryJob: (id: string) => void;
  dismissJob: (id: string) => void;
  isActiveUrl: (url: string, format?: MediaFormat, quality?: string) => boolean;
}
const DownloadsContext = createContext<DownloadsCtx | null>(null);

export function DownloadsProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<DownloadJob[]>([]);
  const hydratedRef = useRef(false);
  const updateJob = useCallback((id: string, patch: Partial<DownloadJob>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);
  useDownloadEvents(updateJob);
  const { pushJob, markCancelled } = useDownloadQueue(updateJob);
  const { runRemoteJob, cancelRemote } = useRemoteDownload(updateJob);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    loadPersistedJobs().then((saved) => {
      const restored = saved.map((j) => (isJobActive(j.status) && !j.remoteJobId ? { ...j, status: 'error' as const, error: 'Interrupted when app closed. Tap Retry.' } : j));
      setJobs(restored);
      restored.filter((j) => isJobActive(j.status) && j.remoteJobId).forEach((j) => { void runRemoteJob(j, j.remoteJobId ?? undefined); });
    });
  }, [runRemoteJob]);
  useEffect(() => { if (hydratedRef.current) savePersistedJobs(jobs); }, [jobs]);

  const enqueue = useCallback((source: JobSource, label: string, bitrate: Bitrate, format: MediaFormat = 'mp3', quality?: string) => {
    const job = createDownloadJob(source, label, bitrate, format, quality);
    setJobs((prev) => [job, ...prev.slice(0, 14)]);
    if (source.kind === 'url') void runRemoteJob(job); else pushJob(job);
  }, [pushJob, runRemoteJob]);

  const cancelJob = useCallback((id: string) => {
    const target = jobs.find((j) => j.id === id);
    if (target?.source.kind === 'url') cancelRemote(target);
    else { markCancelled(id); }
    if (Mp3Engine) { Mp3Engine.cancelDownload(id); Mp3Engine.cancelConversion(id); }
    updateJob(id, { status: 'cancelled', error: 'Cancelled by user.' });
  }, [cancelRemote, jobs, markCancelled, updateJob]);

  const retryJob = useCallback((id: string) => {
    const target = jobs.find((j) => j.id === id);
    if (!target) return;
    const reset: DownloadJob = { ...target, status: 'queued', progress: 0, bytesDownloaded: 0, remoteJobId: null, error: null };
    updateJob(id, reset);
    if (reset.source.kind === 'url') void runRemoteJob(reset); else pushJob(reset);
  }, [jobs, pushJob, runRemoteJob, updateJob]);

  const dismissJob = useCallback((id: string) => setJobs((p) => p.filter((j) => j.id !== id)), []);
  const isActiveUrl = useCallback((url: string, format?: MediaFormat, quality?: string) => (
    jobs.some((j) => j.source.kind === 'url' && j.source.url === url.trim() && isJobActive(j.status) && (!format || j.format === format) && (!quality || j.quality === quality))
  ), [jobs]);
  const value = useMemo(() => ({ jobs, enqueue, cancelJob, retryJob, dismissJob, isActiveUrl }), [jobs, enqueue, cancelJob, retryJob, dismissJob, isActiveUrl]);
  return <DownloadsContext.Provider value={value}>{children}</DownloadsContext.Provider>;
}

export function useDownloads() {
  const ctx = useContext(DownloadsContext);
  if (!ctx) throw new Error('useDownloads must be used inside DownloadsProvider');
  return ctx;
}
