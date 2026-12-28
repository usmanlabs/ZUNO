import { useMemo } from 'react';
import { Alert, FlatList, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useLibrary } from '@/context/LibraryContext';
import { usePlayer } from '@/context/PlayerContext';
import type { Track } from '@/types/track';
import { GradientShell } from '@/components/common/GradientShell';
import { EmptyLibrary } from '@/components/library/EmptyLibrary';
import { LibraryHeader } from '@/components/library/LibraryHeader';
import { SortBar } from '@/components/library/SortBar';
import { TrackRow } from '@/components/library/TrackRow';

export default function LibraryScreen() {
  const { sortedTracks, sortMode, setSortMode, removeTrack } = useLibrary();
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();
  const totalBytes = useMemo(() => sortedTracks.reduce((sum, t) => sum + t.sizeBytes, 0), [sortedTracks]);

  const handlePlay = (track: Track) => {
    if (currentTrack?.id === track.id) { togglePlay(); return; }
    playTrack(track);
  };

  const handleDelete = (track: Track) => {
    Alert.alert('Delete Track', `Remove "${track.title}" from your device?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeTrack(track.id) },
    ]);
  };

  return (
    <GradientShell>
      <LibraryHeader count={sortedTracks.length} totalBytes={totalBytes} />
      <SortBar value={sortMode} onChange={setSortMode} />
      <FlatList
        data={sortedTracks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyLibrary onGoHome={() => router.push('/')} />}
        renderItem={({ item }) => (
          <TrackRow
            track={item}
            active={currentTrack?.id === item.id}
            playing={isPlaying}
            onPress={() => handlePlay(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
      />
    </GradientShell>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingBottom: 28, flexGrow: 1 },
});
