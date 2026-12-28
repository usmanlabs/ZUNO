import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';

interface Props {
  onGoHome: () => void;
}

export function EmptyDownloads({ onGoHome }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconBox}>
        <Ionicons name="arrow-down-circle-outline" size={32} color={Colors.textDim} />
      </View>
      <Text style={styles.title}>No downloads yet</Text>
      <Text style={styles.sub}>Active, completed, and failed media downloads will appear here.</Text>
      <Pressable onPress={onGoHome} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }]}>
        <Text style={styles.btnText}>Extract a URL</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 40 },
  iconBox: {
    width: 64, height: 64, borderRadius: 18,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  title: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  sub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  btn: { marginTop: 20, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.border },
  btnText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
});
