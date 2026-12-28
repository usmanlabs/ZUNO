import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';

interface Props {
  url: string;
  platform: string | null;
  loading: boolean;
  onChangeUrl: (val: string) => void;
  onPaste: () => void;
  onFetch: () => void;
  error: string | null;
}

export function UrlCard({ url, platform, loading, onChangeUrl, onPaste, onFetch, error }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.inputRow, !!error && styles.inputError]}>
        <Ionicons name="link-outline" size={18} color={Colors.textDim} />
        <TextInput
          value={url}
          onChangeText={onChangeUrl}
          onSubmitEditing={onFetch}
          placeholder="https://..."
          placeholderTextColor={Colors.textDim}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="search"
          accessibilityLabel="Media URL"
          style={styles.input}
        />
        {url.length > 0 && (
          <Pressable onPress={() => onChangeUrl('')} hitSlop={10} accessibilityLabel="Clear URL">
            <Ionicons name="close-circle" size={18} color={Colors.textDim} />
          </Pressable>
        )}
        <Pressable onPress={onPaste} hitSlop={6} style={({ pressed }) => [styles.pasteBtn, pressed && styles.pressed]}>
          <Text style={styles.pasteText}>Paste</Text>
        </Pressable>
      </View>
      <View style={styles.metaRow}>
        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={Colors.accent} />
            <Text style={styles.loadingText}>Fetching available formats…</Text>
          </View>
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : platform ? (
          <Text style={styles.platform}>Detected {platform.toUpperCase()}</Text>
        ) : (
          <Text style={styles.hint}>YouTube, Instagram, TikTok, X, SoundCloud, or direct URL</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.surface, borderRadius: 14,
    paddingLeft: 14, paddingRight: 8, paddingVertical: 6,
    borderWidth: 1, borderColor: Colors.border,
  },
  inputError: { borderColor: Colors.danger },
  input: { flex: 1, color: Colors.text, fontSize: 15, paddingVertical: 10 },
  pasteBtn: { backgroundColor: Colors.surfaceAlt, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  pasteText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  metaRow: { minHeight: 20, justifyContent: 'center', paddingHorizontal: 2 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loadingText: { color: Colors.textMuted, fontSize: 13 },
  error: { color: Colors.danger, fontSize: 13, lineHeight: 18 },
  platform: { color: Colors.accent, fontSize: 12, fontWeight: '600', letterSpacing: 0.3 },
  hint: { color: Colors.textDim, fontSize: 12 },
});
