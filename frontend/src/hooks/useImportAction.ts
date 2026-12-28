import * as DocumentPicker from 'expo-document-picker';
import { PICKER_MIME_TYPES, type Bitrate } from '@/constants/config';
import { useDownloads } from '@/context/DownloadsContext';

export function useImportAction(setError: (e: string | null) => void, bitrate: Bitrate) {
  const { enqueue } = useDownloads();

  return async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [...PICKER_MIME_TYPES],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      setError(null);
      enqueue(
        { kind: 'local', uri: asset.uri, name: asset.name, mimeType: asset.mimeType },
        asset.name,
        bitrate
      );
    } catch (err) {
      console.error('[PulseMP3] Local import error:', err);
      setError(err instanceof Error ? err.message : 'Failed to import local file.');
    }
  };
}
