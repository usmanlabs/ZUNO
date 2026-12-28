import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import type { DownloadJob } from '@/types/download';
import { formatBytes, formatPercent } from '@/utils/format';
import { isJobActive, jobStatusLabel } from '@/utils/jobHelpers';
import { IconBtn } from '@/components/common/IconBtn';
import { ProgressBar } from '@/components/common/ProgressBar';

interface Props {
  job: DownloadJob;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function DownloadItemRow({ job, onCancel, onRetry, onDismiss }: Props) {
  const active = isJobActive(job.status);
  const canRetry = job.status === 'error' || job.status === 'cancelled';
  const tint = job.status === 'error' ? Colors.danger : job.status === 'completed' ? Colors.success : Colors.accent;
  const qLabel = job.format === 'mp3' ? `MP3 · ${job.quality} kbps` : `MP4 · ${job.quality}`;
  const meta =
    job.status === 'downloading' && job.bytesTotal > 0
      ? `${formatBytes(job.bytesDownloaded)} / ${formatBytes(job.bytesTotal)}`
      : qLabel;
  const statusLine =
    job.error && (job.status === 'error' || job.status === 'cancelled')
      ? job.error
      : `${jobStatusLabel(job.status)} · ${meta}`;

  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{job.label}</Text>
          <Text style={[styles.status, job.status === 'error' && styles.errText]} numberOfLines={2}>
            {statusLine}
          </Text>
        </View>
        {active ? (
          <IconBtn name="close" size={16} boxSize={32} color={Colors.danger} bg={Colors.dangerSoft} onPress={() => onCancel(job.id)} />
        ) : (
          <View style={styles.actions}>
            {canRetry && <IconBtn name="refresh" size={15} boxSize={32} color={Colors.accent} bg={Colors.accentSoft} onPress={() => onRetry(job.id)} />}
            <IconBtn name="trash-outline" size={15} boxSize={32} color={Colors.textDim} bg="transparent" onPress={() => onDismiss(job.id)} />
          </View>
        )}
      </View>
      <View style={styles.barRow}>
        <View style={styles.barWrap}><ProgressBar progress={job.progress} height={3} tint={tint} /></View>
        <Text style={styles.pct}>{formatPercent(job.progress)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  info: { flex: 1 },
  title: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  status: { color: Colors.textMuted, fontSize: 12, marginTop: 3 },
  errText: { color: Colors.danger },
  actions: { flexDirection: 'row', gap: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barWrap: { flex: 1 },
  pct: { color: Colors.textDim, fontSize: 11, fontWeight: '600', width: 34, textAlign: 'right' },
});
