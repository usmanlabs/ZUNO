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

  private fun parseContentRangeStartTotal(header: String?): Pair<Long, Long>? {
    if (header == null || !header.startsWith("bytes ")) return null
    val body = header.removePrefix("bytes ").trim()
    val slash = body.indexOf('/')
    if (slash <= 0) return null
    val rangePart = body.substring(0, slash)
    val totalPart = body.substring(slash + 1)
    val dash = rangePart.indexOf('-')
    if (dash <= 0) return null
    val start = rangePart.substring(0, dash).toLongOrNull() ?: return null
    val total = totalPart.toLongOrNull() ?: -1L
    return start to total
  }

  private fun readValidator(metaFile: File): Pair<String?, String?> {
    if (!metaFile.exists()) return null to null
    val lines = runCatching { metaFile.readLines() }.getOrDefault(emptyList())
    return lines.getOrNull(0)?.ifBlank { null } to lines.getOrNull(1)?.ifBlank { null }
  }

  private fun writeValidator(metaFile: File, etag: String?, lastMod: String?) {
    runCatching { metaFile.writeText("${etag.orEmpty()}\n${lastMod.orEmpty()}") }
  }

  private fun validatorsMatch(savedEtag: String?, savedMod: String?, etag: String?, lastMod: String?): Boolean {
    if (savedEtag != null && etag != null) return savedEtag == etag
    if (savedMod != null && lastMod != null) return savedMod == lastMod
    return savedEtag == null && savedMod == null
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
    val partFile = File("$resolvedPath.part")
    val metaFile = File("$resolvedPath.part.meta")
    outFile.parentFile?.mkdirs()

    var conn = openAttempt(url, partFile, metaFile)
    try {
      var code = conn.responseCode
      val existingBytes = if (partFile.exists()) partFile.length() else 0L
      val (savedEtag, savedMod) = readValidator(metaFile)
      val serverEtag = conn.getHeaderField("ETag")?.trim()
      val serverMod = conn.getHeaderField("Last-Modified")?.trim()

      val rangeValid = code == 206 && existingBytes > 0L && run {
        val parsed = parseContentRangeStartTotal(conn.getHeaderField("Content-Range"))
        parsed != null && parsed.first == existingBytes && validatorsMatch(savedEtag, savedMod, serverEtag, serverMod)
      }

      if (existingBytes > 0L && (code == 416 || (code == 206 && !rangeValid))) {
        conn.disconnect()
        partFile.delete()
        metaFile.delete()
        conn = DownloadSupport.openWithRedirects(url)
        code = conn.responseCode
      }

      if (code !in 200..299) throw IllegalStateException("HTTP $code: server rejected download")
      val mime = conn.contentType
      if (!DownloadSupport.isSupportedMedia(mime, conn.url.toString())) {
        throw IllegalArgumentException("URL does not point to a direct audio or video file")
      }

      val resuming = code == 206 && rangeValid
      val startOffset = if (resuming) existingBytes else {
        partFile.delete()
        metaFile.delete()
        0L
      }
      val total = if (resuming) {
        parseContentRangeStartTotal(conn.getHeaderField("Content-Range"))?.second?.takeIf { it > 0 }
          ?: (startOffset + conn.contentLengthLong).takeIf { conn.contentLengthLong > 0 } ?: -1L
      } else {
        conn.contentLengthLong
      }
      writeValidator(metaFile, conn.getHeaderField("ETag")?.trim(), conn.getHeaderField("Last-Modified")?.trim())

      var downloaded = startOffset
      var lastEmit = 0L
      conn.inputStream.use { input ->
        FileOutputStream(partFile, resuming).use { output ->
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
      if (outFile.exists()) outFile.delete()
      if (!partFile.renameTo(outFile)) {
        partFile.copyTo(outFile, overwrite = true)
        partFile.delete()
      }
      metaFile.delete()
      onProgress(downloaded, if (total > 0) total else downloaded)
      return mapOf("path" to outFile.absolutePath, "mimeType" to mime, "bytes" to downloaded)
    } catch (err: InterruptedException) {
      partFile.delete()
      metaFile.delete()
      outFile.delete()
      throw err
    } catch (err: IllegalArgumentException) {
      partFile.delete()
      metaFile.delete()
      outFile.delete()
      throw err
    } finally {
      cancelled.remove(taskId)
      conn.disconnect()
    }
  }

  private fun openAttempt(url: String, partFile: File, metaFile: File) =
    if (partFile.exists() && partFile.length() > 0L) {
      val (savedEtag, savedMod) = readValidator(metaFile)
      val headers = buildMap {
        put("Range", "bytes=${partFile.length()}-")
        if (savedEtag != null) put("If-Range", savedEtag)
        else if (savedMod != null) put("If-Range", savedMod)
      }
      DownloadSupport.openWithRedirects(url, headers)
    } else {
      DownloadSupport.openWithRedirects(url)
    }
}
