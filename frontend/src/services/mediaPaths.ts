import { File, Paths } from 'expo-file-system';
import { Mp3Engine } from '../../modules/mp3-engine/src';
import { MIN_FREE_BYTES } from '@/constants/config';
import { ensureDirs, libraryDir, tempDir } from './storage';

export function makeTempFile(taskId: string, ext: string): File {
  ensureDirs();
  return new File(tempDir, `${taskId}.${ext}`);
}

export function makeFinalMp3File(fileName: string): File {
  ensureDirs();
  return new File(libraryDir, fileName);
}

export function makeFinalMediaFile(fileName: string): File {
  ensureDirs();
  return new File(libraryDir, fileName);
}

export function safeDeleteFile(uri: string | null | undefined): void {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Best-effort cleanup
  }
}

export async function ensureFreeSpace(requiredBytes = MIN_FREE_BYTES): Promise<void> {
  const free = Mp3Engine ? await Mp3Engine.getFreeBytes() : Paths.availableDiskSpace;
  if (free > 0 && free < requiredBytes) {
    throw new Error('Insufficient storage space. Free up at least 50 MB and try again.');
  }
}

export function uniqueFileName(base: string, existingNames: Set<string>, ext = 'mp3'): string {
  const re = new RegExp(`\\.${ext}$`, 'i');
  const stem = base.replace(re, '');
  let candidate = `${stem}.${ext}`;
  let counter = 2;
  while (existingNames.has(candidate.toLowerCase())) {
    candidate = `${stem} (${counter}).${ext}`;
    counter += 1;
  }
  return candidate;
}
