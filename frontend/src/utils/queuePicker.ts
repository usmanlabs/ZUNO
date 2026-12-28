import { useCallback } from 'react';
import type { RepeatMode } from '@/types/player';
import type { Track } from '@/types/track';

export function pickNextTrack(
  tracks: Track[],
  currentId: string | null,
  shuffle: boolean,
  repeat: RepeatMode
): Track | null {
  if (tracks.length === 0) return null;
  const idx = tracks.findIndex((t) => t.id === currentId);
  if (repeat === 'one' && idx >= 0) return tracks[idx];
  if (shuffle && tracks.length > 1) {
    let nextIdx = idx;
    while (nextIdx === idx) nextIdx = Math.floor(Math.random() * tracks.length);
    return tracks[nextIdx];
  }
  if (idx < tracks.length - 1) return tracks[idx + 1];
  return repeat === 'all' ? tracks[0] : null;
}

export function pickPrevTrack(tracks: Track[], currentId: string | null): Track | null {
  if (tracks.length === 0) return null;
  const idx = tracks.findIndex((t) => t.id === currentId);
  if (idx > 0) return tracks[idx - 1];
  return tracks[tracks.length - 1];
}

export function useRepeatToggle(setRepeat: React.Dispatch<React.SetStateAction<RepeatMode>>) {
  return useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, [setRepeat]);
}
