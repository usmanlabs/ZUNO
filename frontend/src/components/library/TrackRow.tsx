import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import type { Track } from '@/types/track';
import { formatBytes, formatTime } from '@/utils/format';
import { Artwork } from '@/components/common/Artwork';
import { IconBtn } from '@/components/common/IconBtn';

interface Props {
  track: Track;
  active: boolean;
  playing: boolean;
  onPress: () => void;
  onDelete: () => void;
}

export function TrackRow({ track, active, playing, onPress, onDelete }: Props) {
  const isVideo = track.format === 'mp4';
  const qualityTag = isVideo ? `MP4 · ${track.quality || 'HD'}` : `${track.bitrateKbps} kbps`;
  const statusLine = track.fileMissing
    ? 'File missing on device'
    : `${formatTime(track.durationMs / 1000)} · ${qualityTag} · ${formatBytes(track.sizeBytes)}`;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Artwork uri={track.artworkUri} size={48} radius={8} />
      <View style={styles.meta}>
        <Text style={[styles.title, active && styles.titleActive]} numberOfLines={1}>{track.title}</Text>
        <Text style={styles.artist} numberOfLines={1}>{track.artist}</Text>
        <Text style={[styles.details, track.fileMissing && styles.missingText]} numberOfLines={1}>{statusLine}</Text>
      </View>
      <View style={styles.actions}>
        {active && !track.fileMissing && (
          <Ionicons name={playing ? 'volume-high' : 'pause'} size={16} color={Colors.accent} />
        )}
        {isVideo && !track.fileMissing && (
          <Ionicons name="film-outline" size={16} color={Colors.textDim} />
        )}
        {track.fileMissing && (
          <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
        )}
        <IconBtn name="trash-outline" size={16} boxSize={34} bg="transparent" color={Colors.textDim} onPress={onDelete} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: Colors.border },
  pressed: { opacity: 0.72 },
  meta: { flex: 1 },
  title: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  titleActive: { color: Colors.accent },
  artist: { color: Colors.textMuted, fontSize: 13, marginTop: 2 },
  details: { color: Colors.textDim, fontSize: 11, marginTop: 2 },
  missingText: { color: Colors.danger },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
