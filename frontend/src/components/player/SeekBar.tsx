import { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import { formatTime } from '@/utils/format';

interface Props {
  positionSec: number;
  durationSec: number;
  onSeek: (sec: number) => void;
}

export function SeekBar({ positionSec, durationSec, onSeek }: Props) {
  const [width, setWidth] = useState(1);
  const ratio = durationSec > 0 ? Math.max(0, Math.min(1, positionSec / durationSec)) : 0;

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.max(1, e.nativeEvent.layout.width));
  const handlePress = (x: number) => {
    if (durationSec <= 0) return;
    onSeek(Math.max(0, Math.min(1, x / width)) * durationSec);
  };

  return (
    <View style={styles.wrap}>
      <Pressable onLayout={onLayout} onPress={(e) => handlePress(e.nativeEvent.locationX)} style={styles.touch}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
        </View>
        <View style={[styles.knob, { left: `${ratio * 100}%` }]} />
      </Pressable>
      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(positionSec)}</Text>
        <Text style={styles.time}>{formatTime(durationSec)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 6 },
  touch: { height: 28, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: Colors.surfaceAlt, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Colors.text },
  knob: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.text, marginLeft: -6, top: 8 },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: Colors.textMuted, fontSize: 12, fontWeight: '500' },
});
