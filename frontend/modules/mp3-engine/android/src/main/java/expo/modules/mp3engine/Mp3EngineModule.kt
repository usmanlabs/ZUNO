package expo.modules.mp3engine

import android.content.Context
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class Mp3EngineModule : Module() {
  private val ctx: Context
    get() = requireNotNull(appContext.reactContext) { "React context unavailable" }

  override fun definition() = ModuleDefinition {
    Name("Mp3Engine")
    Events("onDownloadProgress", "onConvertProgress")

    AsyncFunction("getFreeBytes") { StorageHelper.getFreeBytes(ctx) }

    AsyncFunction("downloadFile") Coroutine { taskId: String, url: String, destPath: String ->
      withContext(Dispatchers.IO) {
        MediaDownloader.download(taskId, url, destPath) { downloaded, total ->
          sendEvent("onDownloadProgress", mapOf("taskId" to taskId, "downloaded" to downloaded, "total" to total))
        }
      }
    }

    Function("cancelDownload") { taskId: String -> MediaDownloader.cancel(taskId) }

    AsyncFunction("convertToMp3") Coroutine {
      taskId: String, inPath: String, outPath: String, bitrate: Int, durationMs: Double, title: String, artist: String ->
      FfmpegConverter.convert(taskId, inPath, outPath, bitrate, durationMs.toLong(), title, artist) { progress ->
        sendEvent("onConvertProgress", mapOf("taskId" to taskId, "progress" to progress))
      }
    }

    Function("cancelConversion") { taskId: String -> FfmpegConverter.cancel(taskId) }

    AsyncFunction("extractMetadata") Coroutine { path: String, taskId: String ->
      withContext(Dispatchers.IO) { MediaProbeHelper.probe(ctx, path, taskId) }
    }

    AsyncFunction("saveToMediaStore") Coroutine {
      srcPath: String, fileName: String, title: String, artist: String, durationMs: Double ->
      withContext(Dispatchers.IO) {
        MediaStoreHelper.saveMp3(ctx, srcPath, fileName, title, artist, durationMs.toLong())
      }
    }

    AsyncFunction("saveVideoToMediaStore") Coroutine {
      srcPath: String, fileName: String, title: String ->
      withContext(Dispatchers.IO) {
        MediaStoreHelper.saveMp4(ctx, srcPath, fileName, title)
      }
    }

    AsyncFunction("deleteMediaEntry") Coroutine { contentUri: String ->
      withContext(Dispatchers.IO) { MediaStoreHelper.deleteEntry(ctx, contentUri) }
    }
  }
}
