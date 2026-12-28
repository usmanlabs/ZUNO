import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';

export function BrandHeader() {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>zuno</Text>
      <Text style={styles.sub}>Paste a media link to extract audio or video</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 12, paddingBottom: 24 },
  title: { color: Colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { color: Colors.textMuted, fontSize: 14, marginTop: 4 },
});
