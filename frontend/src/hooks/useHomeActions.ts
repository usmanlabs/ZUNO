import { Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import type { Bitrate } from '@/constants/config';
import { useDownloads } from '@/context/DownloadsContext';
import { useLibrary } from '@/context/LibraryContext';
import type { ExtractMediaResult, MediaFormat } from '@/types/api';
import { extractNameFromUrl } from '@/utils/filename';
import { validateMediaUrl } from '@/utils/urlValidator';
import { useImportAction } from './useImportAction';

export function useHomeActions(
  url: string,
  setUrl: (v: string) => void,
  setError: (e: string | null) => void,
  bitrate: Bitrate,
  onPasteUrl?: (pasted: string) => void,
) {
  const { enqueue, isActiveUrl } = useDownloads();
  const { hasDuplicateUrl } = useLibrary();
  const onImport = useImportAction(setError, bitrate);

  const onPaste = async () => {
    const text = (await Clipboard.getStringAsync()).trim();
    console.log('[PulseMP3] Pasted URL:', text || '(empty clipboard)');
    if (!text) return;
    setUrl(text);
    setError(null);
    Haptics.selectionAsync().catch(() => {});
    onPasteUrl?.(text);
  };

  const startRemoteDownload = (media: ExtractMediaResult, format: MediaFormat, quality: string) => {
    if (isActiveUrl(media.url, format, quality)) {
      setError('This download is already in progress.');
      return;
    }
    const run = () => {
      setError(null);
      const qBitrate: Bitrate = quality === '128' ? 128 : quality === '320' ? 320 : 192;
      enqueue(
        {
          kind: 'url',
          url: media.url,
          platform: media.platform,
          title: media.title,
          author: media.author,
          thumbnail: media.thumbnail,
          durationSec: media.durationSec,
        },
        media.title || extractNameFromUrl(media.url),
        qBitrate,
        format,
        quality,
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    };

    if (hasDuplicateUrl(media.url)) {
      Alert.alert('Duplicate Media', 'This URL is already in your library. Download again?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Download Again', onPress: run },
      ]);
      return;
    }
    run();
  };

  const validateBeforeExtract = () => {
    const res = validateMediaUrl(url);
    if (!res.ok) { setError(res.reason); return null; }
    return res.url;
  };

  return { onPaste, startRemoteDownload, validateBeforeExtract, onImport };
}
