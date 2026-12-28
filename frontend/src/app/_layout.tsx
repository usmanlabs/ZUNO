import { StatusBar } from 'expo-status-bar';
import { Tabs } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TabBarDock } from '@/components/common/TabBarDock';
import { NowPlayingModal } from '@/components/player/NowPlayingModal';
import { DownloadsProvider } from '@/context/DownloadsContext';
import { LibraryProvider } from '@/context/LibraryContext';
import { PlayerProvider } from '@/context/PlayerContext';
import { SettingsProvider } from '@/context/SettingsContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <LibraryProvider>
          <DownloadsProvider>
            <PlayerProvider>
              <StatusBar style="light" />
              <Tabs
                screenOptions={{ headerShown: false }}
                tabBar={(props) => <TabBarDock state={props.state} navigateToTab={props.navigateToTab} />}
              >
                <Tabs.Screen name="index" options={{ title: 'Home' }} />
                <Tabs.Screen name="downloads" options={{ title: 'Downloads' }} />
                <Tabs.Screen name="library" options={{ title: 'Library' }} />
                <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
              </Tabs>
              <NowPlayingModal />
            </PlayerProvider>
          </DownloadsProvider>
        </LibraryProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
