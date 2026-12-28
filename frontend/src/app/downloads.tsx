import { FlatList, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useDownloads } from '@/context/DownloadsContext';
import { isJobActive } from '@/utils/jobHelpers';
import { GradientShell } from '@/components/common/GradientShell';
import { DownloadItemRow } from '@/components/downloads/DownloadItemRow';
import { DownloadsHeader } from '@/components/downloads/DownloadsHeader';
import { EmptyDownloads } from '@/components/downloads/EmptyDownloads';

export default function DownloadsScreen() {
  const { jobs, cancelJob, retryJob, dismissJob } = useDownloads();
  const activeCount = jobs.filter((j) => isJobActive(j.status)).length;
  const finished = jobs.filter((j) => !isJobActive(j.status));

  const clearFinished = () => {
    finished.forEach((j) => dismissJob(j.id));
  };

  return (
    <GradientShell>
      <DownloadsHeader
        activeCount={activeCount}
        totalCount={jobs.length}
        hasFinished={finished.length > 0}
        onClearFinished={clearFinished}
      />
      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyDownloads onGoHome={() => router.push('/')} />}
        renderItem={({ item }) => (
          <DownloadItemRow
            job={item}
            onCancel={cancelJob}
            onRetry={retryJob}
            onDismiss={dismissJob}
          />
        )}
      />
    </GradientShell>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingBottom: 28, flexGrow: 1 },
});
