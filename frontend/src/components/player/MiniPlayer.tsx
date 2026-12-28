import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';
import { Artwork } from '@/components/common/Artwork';
import { IconBtn } from '@/components/common/IconBtn';
import { ProgressBar } from '@/components/common/ProgressBar';

export function MiniPlayer() {
  const { currentTrack, isPlaying, positionSec, durationSec, togglePlay, playNext, setModalOpen } = usePlayer();
  if (!currentTrack) return null;
  const ratio = durationSec > 0 ? positionSec / durationSec : 0;

  return (
    <Pressable onPress={() => setModalOpen(true)} style={styles.wrap}>
      <View style={styles.row}>
        <Artwork uri={currentTrack.artworkUri} size={40} radius={8} />
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{currentTrack.artist}</Text>
        </View>
        <IconBtn name={isPlaying ? 'pause' : 'play'} size={18} boxSize={36} bg="transparent" color={Colors.text} onPress={togglePlay} />
        <IconBtn name="play-skip-forward" size={16} boxSize={34} bg="transparent" color={Colors.textMuted} onPress={playNext} />
      </View>
      <ProgressBar progress={ratio} height={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 10,
    marginBottom: 6,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 8 },
  meta: { flex: 1 },
  title: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  artist: { color: Colors.textMuted, fontSize: 11, marginTop: 1 },
});
