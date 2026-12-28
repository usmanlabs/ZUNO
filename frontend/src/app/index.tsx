import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { useSettings } from '@/context/SettingsContext';
import { useExtractMedia } from '@/hooks/useExtractMedia';
import { useHomeActions } from '@/hooks/useHomeActions';
import { validateMediaUrl } from '@/utils/urlValidator';
import { GradientShell } from '@/components/common/GradientShell';
import { ActionRow } from '@/components/home/ActionRow';
import { BrandHeader } from '@/components/home/BrandHeader';
import { MediaPreviewCard } from '@/components/home/MediaPreviewCard';
import { UrlCard } from '@/components/home/UrlCard';

export default function HomeScreen() {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { defaultBitrate } = useSettings();
  const { loading, mediaInfo, format, quality, setQuality, selectFormat, fetchFormats, reset } = useExtractMedia(setError);
  const { onPaste, startRemoteDownload, validateBeforeExtract, onImport } = useHomeActions(
    url, setUrl, setError, defaultBitrate, (pasted) => { void fetchFormats(pasted); },
  );

  const detectedPlatform = useMemo(() => {
    const check = validateMediaUrl(url);
    return check.ok ? check.platform : null;
  }, [url]);

  const handlePrimary = () => {
    if (mediaInfo) { startRemoteDownload(mediaInfo, format, quality); return; }
    if (validateBeforeExtract()) void fetchFormats(url);
  };

  const primaryLabel = loading
    ? 'Fetching Media…'
    : mediaInfo
      ? `Download ${format.toUpperCase()} (${format === 'mp3' ? `${quality} kbps` : quality})`
      : 'Fetch Media';

  return (
    <GradientShell>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <BrandHeader />
          <UrlCard
            url={url}
            platform={detectedPlatform}
            loading={loading}
            onChangeUrl={(v) => { setUrl(v); if (error) setError(null); if (mediaInfo) reset(); }}
            onPaste={onPaste}
            onFetch={() => { void fetchFormats(url); }}
            error={error}
          />
          {mediaInfo && (
            <MediaPreviewCard
              media={mediaInfo}
              format={format}
              quality={quality}
              onSelectFormat={selectFormat}
              onSelectQuality={setQuality}
            />
          )}
          <ActionRow
            onDownload={handlePrimary}
            onImport={onImport}
            primaryLabel={primaryLabel}
            isDownloadReady={Boolean(mediaInfo)}
            disabled={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
});
