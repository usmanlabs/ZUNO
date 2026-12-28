import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { File, Paths } from 'expo-file-system';
import { BITRATE_OPTIONS, DEFAULT_BITRATE, type Bitrate } from '@/constants/config';

interface SettingsCtx {
  defaultBitrate: Bitrate;
  setDefaultBitrate: (bitrate: Bitrate) => void;
}

const SettingsContext = createContext<SettingsCtx | null>(null);
const settingsFile = new File(Paths.document, 'settings.json');

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [defaultBitrate, setBitrateState] = useState<Bitrate>(DEFAULT_BITRATE);

  useEffect(() => {
    if (!settingsFile.exists) return;
    settingsFile.text().then((raw) => {
      const parsed = JSON.parse(raw) as { defaultBitrate?: number };
      if (BITRATE_OPTIONS.includes(parsed.defaultBitrate as Bitrate)) {
        setBitrateState(parsed.defaultBitrate as Bitrate);
      }
    }).catch(() => {});
  }, []);

  const setDefaultBitrate = useCallback((bitrate: Bitrate) => {
    setBitrateState(bitrate);
    try {
      settingsFile.write(JSON.stringify({ defaultBitrate: bitrate }));
    } catch {
      // Ignore settings write failure
    }
  }, []);

  const value = useMemo(() => ({ defaultBitrate, setDefaultBitrate }), [defaultBitrate, setDefaultBitrate]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
