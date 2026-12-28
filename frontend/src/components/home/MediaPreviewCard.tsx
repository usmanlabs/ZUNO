import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import type { ExtractMediaResult, MediaFormat } from '@/types/api';
import { formatTime } from '@/utils/format';
import { Artwork } from '@/components/common/Artwork';

interface Props {
  media: ExtractMediaResult;
  format: MediaFormat;
  quality: string;
  onSelectFormat: (fmt: MediaFormat) => void;
  onSelectQuality: (q: string) => void;
}

export function MediaPreviewCard({ media, format, quality, onSelectFormat, onSelectQuality }: Props) {
  const options = format === 'mp3'
    ? media.audioBitrates.map((b) => ({ key: String(b), label: `${b} kbps` }))
    : media.videoQualities.map((v) => ({ key: v.label, label: v.label }));

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Artwork uri={media.thumbnail} size={56} radius={10} />
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={2}>{media.title}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {[media.platform.toUpperCase(), media.author, media.durationSec ? formatTime(media.durationSec) : null].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
      <View style={styles.segment}>
        {(['mp3', 'mp4'] as const).map((fmt) => {
          const enabled = fmt === 'mp3' ? media.supportsMp3 : media.supportsMp4;
          const active = format === fmt;
          return (
            <Pressable key={fmt} disabled={!enabled} onPress={() => onSelectFormat(fmt)} style={[styles.segBtn, active && styles.segActive, !enabled && styles.disabled]}>
              <Text style={[styles.segText, active && styles.segTextActive]}>{fmt === 'mp3' ? 'Audio (MP3)' : 'Video (MP4)'}</Text>
            </Pressable>
          );
        })}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.qRow}>
        {options.map((opt) => {
          const active = quality === opt.key;
          return (
            <Pressable key={opt.key} onPress={() => onSelectQuality(opt.key)} style={[styles.qChip, active && styles.qActive]}>
              <Text style={[styles.qText, active && styles.qTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border, marginTop: 18, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  meta: { flex: 1 },
  title: { color: Colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20 },
  sub: { color: Colors.textMuted, fontSize: 12, marginTop: 4 },
  segment: { flexDirection: 'row', backgroundColor: Colors.bgDeep, borderRadius: 10, padding: 3, borderWidth: 1, borderColor: Colors.border },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segActive: { backgroundColor: Colors.surfaceAlt },
  disabled: { opacity: 0.35 },
  segText: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  segTextActive: { color: Colors.text },
  qRow: { flexDirection: 'row', gap: 8 },
  qChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.bgDeep, borderWidth: 1, borderColor: Colors.border },
  qActive: { backgroundColor: Colors.accentSoft, borderColor: Colors.accent },
  qText: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  qTextActive: { color: Colors.accent },
});
