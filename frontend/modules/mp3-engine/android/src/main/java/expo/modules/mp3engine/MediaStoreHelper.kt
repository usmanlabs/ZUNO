package expo.modules.mp3engine

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import java.io.File

object MediaStoreHelper {
  fun saveMp3(context: Context, sourcePath: String, fileName: String, title: String, artist: String, durationMs: Long): String? =
    saveMedia(context, sourcePath, MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, "${Environment.DIRECTORY_MUSIC}/PulseMP3", ContentValues().apply {
      put(MediaStore.Audio.Media.DISPLAY_NAME, fileName)
      put(MediaStore.Audio.Media.MIME_TYPE, "audio/mpeg")
      put(MediaStore.Audio.Media.TITLE, title)
      put(MediaStore.Audio.Media.ARTIST, artist)
      if (durationMs > 0) put(MediaStore.Audio.Media.DURATION, durationMs)
      put(MediaStore.Audio.Media.IS_MUSIC, 1)
    })

  fun saveMp4(context: Context, sourcePath: String, fileName: String, title: String): String? {
    val col = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) MediaStore.Downloads.EXTERNAL_CONTENT_URI else MediaStore.Video.Media.EXTERNAL_CONTENT_URI
    return saveMedia(context, sourcePath, col, "${Environment.DIRECTORY_DOWNLOADS}/PulseMP3", ContentValues().apply {
      put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
      put(MediaStore.MediaColumns.MIME_TYPE, "video/mp4")
      put(MediaStore.MediaColumns.TITLE, title)
    })
  }

  private fun resolveSourceFile(sourcePath: String): File {
    val path = if (sourcePath.startsWith("file://")) Uri.parse(sourcePath).path ?: sourcePath else sourcePath
    return File(path)
  }

  private fun saveMedia(context: Context, sourcePath: String, collection: Uri, relativeDir: String, values: ContentValues): String? {
    val source = resolveSourceFile(sourcePath)
    if (!source.exists()) return null
    val resolver = context.contentResolver
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      values.put(MediaStore.MediaColumns.RELATIVE_PATH, relativeDir)
      values.put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val uri = resolver.insert(collection, values) ?: return null
    return try {
      resolver.openOutputStream(uri)?.use { out -> source.inputStream().use { it.copyTo(out) } }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        values.clear()
        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
        resolver.update(uri, values, null, null)
      }
      uri.toString()
    } catch (_: Throwable) {
      resolver.delete(uri, null, null)
      null
    }
  }

  fun deleteEntry(context: Context, contentUri: String): Boolean = runCatching {
    context.contentResolver.delete(Uri.parse(contentUri), null, null) > 0
  }.getOrDefault(false)
}
