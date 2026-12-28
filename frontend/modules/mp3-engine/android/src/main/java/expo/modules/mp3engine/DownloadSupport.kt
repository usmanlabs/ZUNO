package expo.modules.mp3engine

import java.net.HttpURLConnection
import java.net.URL

object DownloadSupport {
  private val MEDIA_EXTS = setOf(
    "mp3", "m4a", "aac", "wav", "flac", "ogg", "opus", "webm", "mp4", "mov", "mkv", "avi", "3gp"
  )

  fun openWithRedirects(rawUrl: String, extraHeaders: Map<String, String> = emptyMap()): HttpURLConnection {
    var current = URL(rawUrl)
    repeat(6) {
      val conn = (current.openConnection() as HttpURLConnection).apply {
        instanceFollowRedirects = false
        connectTimeout = 15000
        readTimeout = 60000
        setRequestProperty("User-Agent", "PulseMP3/1.0 Android")
        extraHeaders.forEach { (k, v) -> setRequestProperty(k, v) }
      }
      val code = conn.responseCode
      if (code in 300..399) {
        val next = conn.getHeaderField("Location") ?: throw IllegalStateException("Redirect missing target")
        conn.disconnect()
        current = URL(current, next)
      } else {
        return conn
      }
    }
    throw IllegalStateException("Too many redirects")
  }

  fun isSupportedMedia(contentType: String?, finalUrl: String): Boolean {
    val mime = contentType?.substringBefore(";")?.trim()?.lowercase().orEmpty()
    if (mime.startsWith("audio/") || mime.startsWith("video/")) return true
    if (mime.startsWith("text/") || mime.contains("json") || mime.contains("html")) return false
    val ext = finalUrl.substringBefore("?").substringAfterLast(".", "").lowercase()
    return ext in MEDIA_EXTS
  }
}
