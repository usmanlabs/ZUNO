import { Mp3Engine } from '../../modules/mp3-engine/src';
import type { SortMode, Track } from '@/types/track';
import { safeDeleteFile } from '@/services/mediaPaths';

export function deleteTrackFiles(track: Track): void {
  safeDeleteFile(track.fileUri);
  safeDeleteFile(track.artworkUri);
  if (track.mediaStoreUri && Mp3Engine) {
    Mp3Engine.deleteMediaEntry(track.mediaStoreUri);
  }
}

export function sortTracks(tracks: Track[], mode: SortMode): Track[] {
  const copy = [...tracks];
  if (mode === 'title') return copy.sort((a, b) => a.title.localeCompare(b.title));
  if (mode === 'artist') return copy.sort((a, b) => a.artist.localeCompare(b.artist));
  return copy.sort((a, b) => b.addedAt - a.addedAt);
}
