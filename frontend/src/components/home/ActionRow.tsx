import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';

interface Props {
  onDownload: () => void;
  onImport: () => void;
  primaryLabel?: string;
  isDownloadReady?: boolean;
  disabled?: boolean;
}

export function ActionRow({ onDownload, onImport, primaryLabel = 'Fetch Media', isDownloadReady, disabled }: Props) {
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onDownload}
        disabled={disabled}
        style={({ pressed }) => [
          styles.primaryBtn,
          isDownloadReady && styles.downloadBtn,
          (pressed || disabled) && { opacity: disabled ? 0.45 : 0.84 },
        ]}
      >
        <Ionicons name={isDownloadReady ? 'arrow-down-outline' : 'search-outline'} size={18} color={isDownloadReady ? Colors.ink : Colors.bg} />
        <Text style={[styles.primaryText, isDownloadReady && styles.downloadText]}>{primaryLabel}</Text>
      </Pressable>
      <Pressable onPress={onImport} style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.7 }]}>
        <Ionicons name="folder-open-outline" size={16} color={Colors.textMuted} />
        <Text style={styles.secondaryText}>Import local audio or video</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 20, gap: 14 },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 15, borderRadius: 12, backgroundColor: Colors.text,
  },
  downloadBtn: { backgroundColor: Colors.accent },
  primaryText: { color: Colors.bg, fontSize: 15, fontWeight: '700' },
  downloadText: { color: Colors.ink },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10 },
  secondaryText: { color: Colors.textMuted, fontSize: 13, fontWeight: '500' },
});
