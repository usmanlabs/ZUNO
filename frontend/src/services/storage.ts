import { Directory, File, Paths } from 'expo-file-system';
import {
  ACTIVE_JOBS_FILE,
  LIBRARY_DIR_NAME,
  LIBRARY_INDEX_FILE,
  TEMP_DIR_NAME,
} from '@/constants/config';
import type { DownloadJob } from '@/types/download';
import type { Track } from '@/types/track';

export const libraryDir = new Directory(Paths.document, LIBRARY_DIR_NAME);
export const tempDir = new Directory(Paths.cache, TEMP_DIR_NAME);
const indexFile = new File(Paths.document, LIBRARY_INDEX_FILE);
const activeJobsFile = new File(Paths.document, ACTIVE_JOBS_FILE);

export function ensureDirs(): void {
  if (!libraryDir.exists) libraryDir.create({ intermediates: true, idempotent: true });
  if (!tempDir.exists) tempDir.create({ intermediates: true, idempotent: true });
}

export async function loadTracks(): Promise<Track[]> {
  ensureDirs();
  if (!indexFile.exists) return [];
  try {
    const raw = await indexFile.text();
    const parsed = JSON.parse(raw) as Track[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((t) => ({
      ...t,
      format: t.format ?? 'mp3',
      fileMissing: !new File(t.fileUri).exists,
    }));
  } catch {
    return [];
  }
}

export function saveTracks(tracks: Track[]): void {
  ensureDirs();
  indexFile.write(JSON.stringify(tracks));
}

export async function loadPersistedJobs(): Promise<DownloadJob[]> {
  ensureDirs();
  if (!activeJobsFile.exists) return [];
  try {
    const parsed = JSON.parse(await activeJobsFile.text()) as DownloadJob[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePersistedJobs(jobs: DownloadJob[]): void {
  ensureDirs();
  activeJobsFile.write(JSON.stringify(jobs.slice(0, 15)));
}

export function cleanupTempDir(): void {
  try {
    if (tempDir.exists) tempDir.delete();
    tempDir.create({ intermediates: true, idempotent: true });
  } catch {
    // Ignore cleanup errors on startup
  }
}
