import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import type { SortMode } from '@/types/track';

const OPTIONS: { key: SortMode; label: string }[] = [
  { key: 'recent', label: 'Recent' },
  { key: 'title', label: 'Title' },
  { key: 'artist', label: 'Artist' },
];

interface Props {
  value: SortMode;
  onChange: (mode: SortMode) => void;
}

export function SortBar({ value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.segment}>
        {OPTIONS.map((opt) => {
          const active = value === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => onChange(opt.key)}
              style={[styles.btn, active && styles.btnActive]}
            >
              <Text style={[styles.text, active && styles.textActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, marginBottom: 12 },
  segment: {
    flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 10,
    padding: 3, borderWidth: 1, borderColor: Colors.border,
  },
  btn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  btnActive: { backgroundColor: Colors.surfaceAlt },
  text: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  textActive: { color: Colors.text },
});
