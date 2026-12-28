export type RepeatMode = 'off' | 'all' | 'one';

export interface PlayerSnapshot {
  currentTrackId: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  positionSec: number;
  durationSec: number;
  shuffle: boolean;
  repeat: RepeatMode;
  modalOpen: boolean;
}
