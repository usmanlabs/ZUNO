import { StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/colors';

interface Props {
  progress: number;
  height?: number;
  tint?: string;
}

export function ProgressBar({ progress, height = 4, tint = Colors.accent }: Props) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.fill,
          { width: `${pct}%`, backgroundColor: tint, borderRadius: height / 2 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
