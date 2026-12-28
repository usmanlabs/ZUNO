import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';
import { usePlayer } from '@/context/PlayerContext';
import { Artwork } from '@/components/common/Artwork';
import { IconBtn } from '@/components/common/IconBtn';
import { SeekBar } from './SeekBar';
import { TransportControls } from './TransportControls';

export function NowPlayingModal() {
  const p = usePlayer();
  if (!p.currentTrack) return null;

  return (
    <Modal visible={p.modalOpen} animationType="slide" statusBarTranslucent onRequestClose={() => p.setModalOpen(false)}>
      <View style={styles.root}>
        <SafeAreaView style={styles.body}>
          <View style={styles.header}>
            <IconBtn name="chevron-down" size={22} bg="transparent" color={Colors.textMuted} onPress={() => p.setModalOpen(false)} />
            <Text style={styles.badge}>NOW PLAYING · {p.currentTrack.bitrateKbps} KBPS</Text>
            <View style={styles.spacer} />
          </View>
          <View style={styles.artWrap}>
            <Artwork uri={p.currentTrack.artworkUri} size={272} radius={16} />
          </View>
          <View style={styles.meta}>
            <Text style={styles.title} numberOfLines={2}>{p.currentTrack.title}</Text>
            <Text style={styles.artist} numberOfLines={1}>{p.currentTrack.artist}</Text>
          </View>
          <SeekBar positionSec={p.positionSec} durationSec={p.durationSec} onSeek={p.seekTo} />
          <View style={styles.controls}>
            <TransportControls
              isPlaying={p.isPlaying} shuffle={p.shuffle} repeat={p.repeat}
              onTogglePlay={p.togglePlay} onPrev={p.playPrev} onNext={p.playNext}
              onToggleShuffle={p.toggleShuffle} onToggleRepeat={p.toggleRepeat}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  body: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between', paddingVertical: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { color: Colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.8 },
  spacer: { width: 40 },
  artWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: 16 },
  meta: { alignItems: 'center', marginBottom: 12 },
  title: { color: Colors.text, fontSize: 21, fontWeight: '700', textAlign: 'center', letterSpacing: -0.3 },
  artist: { color: Colors.textMuted, fontSize: 15, marginTop: 6 },
  controls: { marginTop: 16, marginBottom: 20 },
});
