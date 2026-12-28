import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';

interface Props {
  activeCount: number;
  totalCount: number;
  hasFinished: boolean;
  onClearFinished: () => void;
}

export function DownloadsHeader({ activeCount, totalCount, hasFinished, onClearFinished }: Props) {
  const sub = activeCount > 0
    ? `${activeCount} active · ${totalCount} total`
    : totalCount > 0
      ? `${totalCount} ${totalCount === 1 ? 'item' : 'items'}`
      : 'Queue is empty';

  return (
    <View style={styles.wrap}>
      <View>
        <Text style={styles.title}>Downloads</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
      {hasFinished && (
        <Pressable onPress={onClearFinished} hitSlop={8} style={({ pressed }) => pressed && { opacity: 0.65 }}>
          <Text style={styles.clear}>Clear finished</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { color: Colors.textMuted, fontSize: 13, marginTop: 4 },
  clear: { color: Colors.accent, fontSize: 13, fontWeight: '600', paddingBottom: 2 },
});
