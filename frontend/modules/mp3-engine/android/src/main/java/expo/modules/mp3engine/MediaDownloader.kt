package expo.modules.mp3engine

import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean

object MediaDownloader {
  private val cancelled = ConcurrentHashMap<String, AtomicBoolean>()

  fun cancel(taskId: String) {
    cancelled[taskId]?.set(true)
  }

  fun download(
    taskId: String,
    url: String,
    destPath: String,
    onProgress: (downloaded: Long, total: Long) -> Unit
  ): Map<String, Any?> {
    val flag = AtomicBoolean(false)
    cancelled[taskId] = flag
    val resolvedPath = if (destPath.startsWith("file://")) Uri.parse(destPath).path ?: destPath else destPath
    val outFile = File(resolvedPath)
    outFile.parentFile?.mkdirs()
    val conn = DownloadSupport.openWithRedirects(url)
    try {
      val code = conn.responseCode
      if (code !in 200..299) throw IllegalStateException("HTTP $code: server rejected download")
      val mime = conn.contentType
      if (!DownloadSupport.isSupportedMedia(mime, conn.url.toString())) {
        throw IllegalArgumentException("URL does not point to a direct audio or video file")
      }
      val total = conn.contentLengthLong
      var downloaded = 0L
      var lastEmit = 0L
      conn.inputStream.use { input ->
        FileOutputStream(outFile).use { output ->
          val buf = ByteArray(32 * 1024)
          while (true) {
            if (flag.get()) throw InterruptedException("CANCELLED")
            val read = input.read(buf)
            if (read <= 0) break
            output.write(buf, 0, read)
            downloaded += read
            val now = System.currentTimeMillis()
            if (now - lastEmit >= 120L) { lastEmit = now; onProgress(downloaded, total) }
          }
        }
      }
      onProgress(downloaded, if (total > 0) total else downloaded)
      return mapOf("path" to outFile.absolutePath, "mimeType" to mime, "bytes" to downloaded)
    } catch (err: Throwable) {
      outFile.delete()
      throw err
    } finally {
      cancelled.remove(taskId)
      conn.disconnect()
    }
  }
}
