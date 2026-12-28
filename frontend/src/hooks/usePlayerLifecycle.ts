import { useEffect, useRef } from 'react';
import { setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { RepeatMode } from '@/types/player';
import type { Track } from '@/types/track';

export function useAudioModeSetup(): void {
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);
}

export function useTrackFinish(
  didJustFinish: boolean,
  currentTrack: Track | null,
  repeat: RepeatMode,
  player: AudioPlayer,
  playNext: () => void
) {
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!currentTrack) { handledRef.current = null; return; }
    if (!didJustFinish) { handledRef.current = null; return; }
    if (handledRef.current === currentTrack.id) return;
    handledRef.current = currentTrack.id;
    if (repeat === 'one') {
      void player.seekTo(0);
      player.play();
      handledRef.current = null;
    } else {
      playNext();
    }
  }, [didJustFinish, currentTrack, repeat, player, playNext]);
}
