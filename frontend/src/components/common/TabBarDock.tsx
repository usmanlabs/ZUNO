import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { useDownloads } from '@/context/DownloadsContext';
import { isJobActive } from '@/utils/jobHelpers';
import { MiniPlayer } from '@/components/player/MiniPlayer';

interface TabDockProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}

const ITEMS: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; active: keyof typeof Ionicons.glyphMap }> = {
  index: { label: 'Home', icon: 'home-outline', active: 'home' },
  downloads: { label: 'Downloads', icon: 'arrow-down-circle-outline', active: 'arrow-down-circle' },
  library: { label: 'Library', icon: 'musical-notes-outline', active: 'musical-notes' },
  settings: { label: 'Settings', icon: 'settings-outline', active: 'settings' },
};

export function TabBarDock({ state, navigateToTab }: TabDockProps) {
  const insets = useSafeAreaInsets();
  const { jobs } = useDownloads();
  const activeCount = jobs.filter((j) => isJobActive(j.status)).length;

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <MiniPlayer />
      <View style={styles.bar}>
        {state.routes.map((route, idx) => {
          const focused = state.index === idx;
          const cfg = ITEMS[route.name] ?? ITEMS.index;
          return (
            <Pressable key={route.key} onPress={() => navigateToTab(route.key)} style={styles.item} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
              <View>
                <Ionicons name={focused ? cfg.active : cfg.icon} size={21} color={focused ? Colors.text : Colors.textDim} />
                {route.name === 'downloads' && activeCount > 0 && (
                  <View style={styles.badge}><Text style={styles.badgeText}>{activeCount}</Text></View>
                )}
              </View>
              <Text style={[styles.label, focused && styles.labelActive]}>{cfg.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { backgroundColor: Colors.bg, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 4 },
  bar: { flexDirection: 'row', paddingHorizontal: 8, paddingTop: 4 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 3 },
  label: { color: Colors.textDim, fontSize: 11, fontWeight: '500' },
  labelActive: { color: Colors.text, fontWeight: '600' },
  badge: {
    position: 'absolute', top: -4, right: -8, minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: Colors.ink, fontSize: 10, fontWeight: '800' },
});
