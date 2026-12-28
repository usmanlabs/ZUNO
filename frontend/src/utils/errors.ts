const ERROR_CODE_MESSAGES: Record<string, string> = {
  INVALID_URL: 'Please enter a valid http:// or https:// media URL.',
  UNSUPPORTED_URL: 'This platform or URL is not supported.',
  MEDIA_UNAVAILABLE: 'Media is private, removed, or unavailable.',
  AUTH_REQUIRED: 'This video requires login or age verification.',
  DRM_PROTECTED: 'DRM-protected media cannot be downloaded.',
  LIVE_STREAM_UNSUPPORTED: 'Live streams are not supported.',
  DURATION_LIMIT: 'This video exceeds the maximum allowed length.',
  FORMAT_UNAVAILABLE: 'Selected quality is unavailable. Choose another option.',
  NO_FORMATS: 'No downloadable formats were found for this link.',
  EXTRACTION_TIMEOUT: 'Media lookup timed out. Please try again.',
  EXTRACTION_FAILED: 'Could not read media details from this link.',
  JOB_NOT_FOUND: 'Download session expired on the server. Tap Retry.',
  FILE_EXPIRED: 'Download link expired. Tap Retry to download again.',
  INVALID_OR_EXPIRED_LINK: 'Download link expired. Tap Retry to download again.',
  FILE_TOO_LARGE: 'This video exceeds the 500 MB server file size limit.',
  INVALID_MEDIA_OUTPUT: 'Processed media file was invalid. Tap Retry.',
  MP4_VIDEO_MISSING: 'Downloaded stream is missing video. Tap Retry.',
  INSUFFICIENT_STORAGE: 'Server temporary storage is full. Please try again shortly.',
  FFMPEG_FAILED: 'Audio/video processing failed on the server.',
  DOWNLOAD_TIMEOUT: 'Download timed out. Tap Retry to try again.',
  WORKER_UNREACHABLE: 'Backend worker is currently unavailable.',
  WORKER_TIMEOUT: 'Backend took too long to respond. Please try again.',
};

export function mapErrorCode(code: string | undefined, fallback: string): string {
  if (code === 'UNSUPPORTED_URL' && fallback && fallback.includes('Playlist and channel')) {
    return fallback;
  }
  if (code && ERROR_CODE_MESSAGES[code]) return ERROR_CODE_MESSAGES[code];
  return fallback;
}

export function isCancelError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.message.includes('CANCELLED') || err.name === 'AbortError';
}

export function describeError(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    const fallback = err instanceof Error ? err.message : 'Request failed.';
    return mapErrorCode(err.code, fallback);
  }
  if (err instanceof Error) {
    const msg = err.message;
    if (msg.includes('CANCELLED')) return 'Download cancelled.';
    if (msg.includes('Network request failed') || msg.includes('Unable to resolve host')) {
      return 'Cannot reach backend server. Check your internet or API URL.';
    }
    if (msg.includes('timed out') || msg.includes('Timeout') || err.name === 'AbortError') {
      return 'Connection timed out. Please try again.';
    }
    if (msg.includes('ENOSPC') || msg.includes('No space') || msg.includes('Insufficient storage')) {
      return 'Not enough free storage on your device.';
    }
    return msg.length > 140 ? `${msg.slice(0, 140)}…` : msg;
  }
  return 'Unexpected error occurred.';
}
