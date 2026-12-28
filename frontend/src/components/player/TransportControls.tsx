import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import type { RepeatMode } from '@/types/player';
import { IconBtn } from '@/components/common/IconBtn';

interface Props {
  isPlaying: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
}

export function TransportControls({
  isPlaying, shuffle, repeat, onTogglePlay, onPrev, onNext, onToggleShuffle, onToggleRepeat,
}: Props) {
  const repeatColor = repeat === 'off' ? Colors.textMuted : Colors.accent;

  return (
    <View style={styles.row}>
      <IconBtn
        name="shuffle"
        size={21}
        bg="transparent"
        color={shuffle ? Colors.accent : Colors.textMuted}
        onPress={onToggleShuffle}
      />
      <IconBtn name="play-skip-back" size={26} bg="transparent" boxSize={50} color={Colors.text} onPress={onPrev} />
      <Pressable onPress={onTogglePlay} style={({ pressed }) => [styles.playBtn, pressed && { opacity: 0.85 }]}>
        <Ionicons name={isPlaying ? 'pause' : 'play'} size={30} color={Colors.bg} style={!isPlaying ? { marginLeft: 3 } : undefined} />
      </Pressable>
      <IconBtn name="play-skip-forward" size={26} bg="transparent" boxSize={50} color={Colors.text} onPress={onNext} />
      <View>
        <IconBtn name="repeat" size={21} bg="transparent" color={repeatColor} onPress={onToggleRepeat} />
        {repeat === 'one' && <View style={styles.dot} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingHorizontal: 8 },
  playBtn: { width: 66, height: 66, borderRadius: 33, backgroundColor: Colors.text, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', bottom: 4, alignSelf: 'center', width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.accent },
});
