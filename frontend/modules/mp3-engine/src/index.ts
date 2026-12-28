import { requireOptionalNativeModule } from 'expo';
import type { EventSubscription } from 'expo-modules-core';
import type {
  ConvertProgressEvent,
  DownloadProgressEvent,
  DownloadResult,
  MediaMetadata,
} from './types';

interface NativeMp3Engine {
  getFreeBytes(): Promise<number>;
  downloadFile(taskId: string, url: string, destPath: string): Promise<DownloadResult>;
  cancelDownload(taskId: string): void;
  convertToMp3(
    taskId: string,
    inPath: string,
    outPath: string,
    bitrate: number,
    durationMs: number,
    title: string,
    artist: string
  ): Promise<string>;
  cancelConversion(taskId: string): void;
  extractMetadata(path: string, taskId: string): Promise<MediaMetadata>;
  saveToMediaStore(
    srcPath: string,
    fileName: string,
    title: string,
    artist: string,
    durationMs: number
  ): Promise<string | null>;
  saveVideoToMediaStore(srcPath: string, fileName: string, title: string): Promise<string | null>;
  deleteMediaEntry(contentUri: string): Promise<boolean>;
  addListener(eventName: 'onDownloadProgress', listener: (e: DownloadProgressEvent) => void): EventSubscription;
  addListener(eventName: 'onConvertProgress', listener: (e: ConvertProgressEvent) => void): EventSubscription;
}

export const Mp3Engine = requireOptionalNativeModule<NativeMp3Engine>('Mp3Engine');
export const isMp3EngineAvailable = Mp3Engine !== null;
export * from './types';
