export const BITRATE_OPTIONS = [128, 192, 320] as const;
export type Bitrate = (typeof BITRATE_OPTIONS)[number];

export const DEFAULT_BITRATE: Bitrate = 192;
export const MIN_FREE_BYTES = 50 * 1024 * 1024;
export const LIBRARY_DIR_NAME = 'pulse_library';
export const TEMP_DIR_NAME = 'pulse_temp';
export const LIBRARY_INDEX_FILE = 'library.json';
export const ACTIVE_JOBS_FILE = 'active_jobs.json';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:3000'
).replace(/\/+$/, '');
export const API_TIMEOUT_MS = 45000;
export const POLL_INTERVAL_MS = 1200;

export const MEDIA_EXTENSIONS = [
  'mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus', 'webm', 'mp4', 'mov', 'mkv', 'avi', '3gp',
] as const;

export const PICKER_MIME_TYPES = [
  'audio/*',
  'video/mp4',
  'video/webm',
  'video/x-matroska',
  'video/quicktime',
] as const;
