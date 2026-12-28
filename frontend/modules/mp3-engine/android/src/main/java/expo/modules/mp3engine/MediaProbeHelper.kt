package expo.modules.mp3engine

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import java.io.File

object MediaProbeHelper {
  fun probe(context: Context, path: String, taskId: String): Map<String, Any?> {
    val retriever = MediaMetadataRetriever()
    return try {
      if (path.startsWith("content://")) {
        retriever.setDataSource(context, Uri.parse(path))
      } else {
        retriever.setDataSource(path.removePrefix("file://"))
      }
      val artBytes = retriever.embeddedPicture
      val artPath = artBytes?.let { saveArtwork(context, it, taskId) }
      mapOf(
        "title" to retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE),
        "artist" to retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST),
        "album" to retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ALBUM),
        "durationMs" to (retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L),
        "artworkUri" to artPath?.let { "file://$it" }
      )
    } catch (_: Throwable) {
      mapOf("title" to null, "artist" to null, "album" to null, "durationMs" to 0L, "artworkUri" to null)
    } finally {
      runCatching { retriever.release() }
    }
  }

  private fun saveArtwork(context: Context, bytes: ByteArray, taskId: String): String {
    val dir = File(context.filesDir, "artwork").apply { mkdirs() }
    val out = File(dir, "$taskId.jpg")
    out.writeBytes(bytes)
    return out.absolutePath
  }
}
