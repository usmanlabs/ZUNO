import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { File } from 'expo-file-system';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { RepeatMode } from '@/types/player';
import type { Track } from '@/types/track';
import { useAudioModeSetup, useTrackFinish } from '@/hooks/usePlayerLifecycle';
import { pickNextTrack, pickPrevTrack, useRepeatToggle } from '@/utils/queuePicker';
import { useLibrary } from './LibraryContext';

interface PlayerCtx {
  currentTrack: Track | null; isPlaying: boolean; positionSec: number; durationSec: number;
  shuffle: boolean; repeat: RepeatMode; modalOpen: boolean; setModalOpen: (v: boolean) => void;
  playTrack: (track: Track) => void; togglePlay: () => void; seekTo: (sec: number) => void;
  playNext: () => void; playPrev: () => void; toggleShuffle: () => void; toggleRepeat: () => void;
}
const PlayerContext = createContext<PlayerCtx | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { sortedTracks, markTrackMissing } = useLibrary();
  const audioTracks = useMemo(() => sortedTracks.filter((t) => t.format !== 'mp4' && !t.fileMissing), [sortedTracks]);
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [modalOpen, setModalOpen] = useState(false);
  const toggleRepeat = useRepeatToggle(setRepeat);
  useAudioModeSetup();

  const playTrack = useCallback((track: Track) => {
    if (!new File(track.fileUri).exists) {
      markTrackMissing(track.id);
      Alert.alert('File Unavailable', 'This file is no longer on your device. You can remove it from history.');
      return;
    }
    if (track.format === 'mp4') {
      Alert.alert('Video Saved', `"${track.fileName}" is saved in Downloads/PulseMP3 on your device.`);
      return;
    }
    setCurrentTrack(track);
    player.replace({ uri: track.fileUri, name: track.title });
    player.setActiveForLockScreen(true, { title: track.title, artist: track.artist, artworkUrl: track.artworkUri ?? undefined });
    player.play();
  }, [markTrackMissing, player]);

  const playNext = useCallback(() => {
    const next = pickNextTrack(audioTracks, currentTrack?.id ?? null, shuffle, repeat);
    if (next) playTrack(next);
  }, [audioTracks, currentTrack, shuffle, repeat, playTrack]);

  const playPrev = useCallback(() => {
    if (status.currentTime > 3) { void player.seekTo(0); return; }
    const prev = pickPrevTrack(audioTracks, currentTrack?.id ?? null);
    if (prev) playTrack(prev);
  }, [audioTracks, currentTrack, status.currentTime, player, playTrack]);

  useTrackFinish(status.didJustFinish, currentTrack, repeat, player, playNext);
  const togglePlay = useCallback(() => { if (!currentTrack) return; if (status.playing) player.pause(); else player.play(); }, [currentTrack, status.playing, player]);
  const seekTo = useCallback((sec: number) => { void player.seekTo(sec); }, [player]);
  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const durationSec = status.duration > 0 ? status.duration : (currentTrack ? currentTrack.durationMs / 1000 : 0);
  const value = useMemo(() => ({ currentTrack, isPlaying: status.playing, positionSec: status.currentTime, durationSec, shuffle, repeat, modalOpen, setModalOpen, playTrack, togglePlay, seekTo, playNext, playPrev, toggleShuffle, toggleRepeat }), [currentTrack, status.playing, status.currentTime, durationSec, shuffle, repeat, modalOpen, playTrack, togglePlay, seekTo, playNext, playPrev, toggleShuffle, toggleRepeat]);
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
