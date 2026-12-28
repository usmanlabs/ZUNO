import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { SortMode, Track } from '@/types/track';
import { cleanupTempDir, loadTracks, saveTracks } from '@/services/storage';
import { deleteTrackFiles, sortTracks } from '@/utils/libraryHelpers';

interface LibraryContextValue {
  tracks: Track[];
  sortedTracks: Track[];
  sortMode: SortMode;
  setSortMode: (mode: SortMode) => void;
  addTrack: (track: Track) => void;
  removeTrack: (id: string) => void;
  markTrackMissing: (id: string) => void;
  hasDuplicateUrl: (url: string) => boolean;
  existingNames: () => Set<string>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('recent');

  useEffect(() => {
    cleanupTempDir();
    loadTracks().then(setTracks);
  }, []);

  const addTrack = useCallback((track: Track) => {
    setTracks((prev) => { const next = [track, ...prev]; saveTracks(next); return next; });
  }, []);

  const removeTrack = useCallback((id: string) => {
    setTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) deleteTrackFiles(target);
      const next = prev.filter((t) => t.id !== id);
      saveTracks(next);
      return next;
    });
  }, []);

  const markTrackMissing = useCallback((id: string) => {
    setTracks((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, fileMissing: true } : t));
      saveTracks(next);
      return next;
    });
  }, []);

  const hasDuplicateUrl = useCallback((url: string) => tracks.some((t) => !t.fileMissing && t.sourceUrl === url.trim()), [tracks]);
  const existingNames = useCallback(() => new Set(tracks.map((t) => t.fileName.toLowerCase())), [tracks]);
  const sortedTracks = useMemo(() => sortTracks(tracks, sortMode), [tracks, sortMode]);

  const value = useMemo(
    () => ({ tracks, sortedTracks, sortMode, setSortMode, addTrack, removeTrack, markTrackMissing, hasDuplicateUrl, existingNames }),
    [tracks, sortedTracks, sortMode, addTrack, removeTrack, markTrackMissing, hasDuplicateUrl, existingNames]
  );
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
