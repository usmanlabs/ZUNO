import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import { formatBytes } from '@/utils/format';

interface Props {
  count: number;
  totalBytes: number;
}

export function LibraryHeader({ count, totalBytes }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Library</Text>
      <Text style={styles.sub}>
        {count} {count === 1 ? 'item' : 'items'} · {formatBytes(totalBytes)} offline
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { color: Colors.textMuted, fontSize: 13, marginTop: 4 },
});
