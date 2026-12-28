import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';

interface Props {
  children: React.ReactNode;
}

export function GradientShell({ children }: Props) {
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.flex} edges={['top']}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  flex: { flex: 1 },
});
