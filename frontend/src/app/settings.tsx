import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Colors } from '@/constants/colors';
import { API_BASE_URL, BITRATE_OPTIONS } from '@/constants/config';
import { useDownloads } from '@/context/DownloadsContext';
import { useLibrary } from '@/context/LibraryContext';
import { useSettings } from '@/context/SettingsContext';
import { formatBytes } from '@/utils/format';
import { isJobActive } from '@/utils/jobHelpers';
import { GradientShell } from '@/components/common/GradientShell';

export default function SettingsScreen() {
  const { defaultBitrate, setDefaultBitrate } = useSettings();
  const { tracks } = useLibrary();
  const { jobs, dismissJob } = useDownloads();
  const totalBytes = useMemo(() => tracks.reduce((sum, t) => sum + t.sizeBytes, 0), [tracks]);
  const finished = jobs.filter((j) => !isJobActive(j.status));
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <GradientShell>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.section}>Audio & Imports</Text>
        <View style={styles.card}>
          <Text style={styles.rowTitle}>Default MP3 Bitrate</Text>
          <Text style={styles.rowSub}>Applied when importing local audio or video files</Text>
          <View style={styles.segment}>
            {BITRATE_OPTIONS.map((rate) => (
              <Pressable key={rate} onPress={() => setDefaultBitrate(rate)} style={[styles.segBtn, defaultBitrate === rate && styles.segActive]}>
                <Text style={[styles.segText, defaultBitrate === rate && styles.segTextActive]}>{rate} kbps</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text style={styles.section}>Storage & Queue</Text>
        <View style={styles.card}>
          <View style={styles.kvRow}>
            <Text style={styles.rowTitle}>Offline Library</Text>
            <Text style={styles.kvVal}>{tracks.length} items · {formatBytes(totalBytes)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.kvRow}>
            <Text style={styles.rowTitle}>Finished Downloads</Text>
            {finished.length > 0 ? (
              <Pressable onPress={() => finished.forEach((j) => dismissJob(j.id))} hitSlop={8}>
                <Text style={styles.clear}>Clear ({finished.length})</Text>
              </Pressable>
            ) : <Text style={styles.kvVal}>None</Text>}
          </View>
        </View>
        <Text style={styles.section}>About</Text>
        <View style={styles.card}>
          <View style={styles.kvRow}><Text style={styles.rowTitle}>Version</Text><Text style={styles.kvVal}>{version}</Text></View>
          <View style={styles.divider} />
          <View style={styles.kvRow}><Text style={styles.rowTitle}>API Server</Text><Text style={styles.kvVal} numberOfLines={1}>{API_BASE_URL}</Text></View>
        </View>
      </ScrollView>
    </GradientShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6, marginBottom: 20 },
  section: { color: Colors.textDim, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8, marginTop: 16 },
  card: { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 10 },
  rowTitle: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  rowSub: { color: Colors.textMuted, fontSize: 12 },
  segment: { flexDirection: 'row', backgroundColor: Colors.bgDeep, borderRadius: 10, padding: 3, borderWidth: 1, borderColor: Colors.border, marginTop: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segActive: { backgroundColor: Colors.surfaceAlt },
  segText: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  segTextActive: { color: Colors.text },
  kvRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 2 },
  kvVal: { color: Colors.textMuted, fontSize: 13, flexShrink: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: Colors.border },
  clear: { color: Colors.accent, fontSize: 13, fontWeight: '600' },
});
