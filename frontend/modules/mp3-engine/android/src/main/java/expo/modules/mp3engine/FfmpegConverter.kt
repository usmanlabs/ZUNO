package expo.modules.mp3engine

import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.concurrent.ConcurrentHashMap
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.suspendCancellableCoroutine

object FfmpegConverter {
  private val sessions = ConcurrentHashMap<String, Long>()

  fun cancel(taskId: String) {
    sessions.remove(taskId)?.let { FFmpegKit.cancel(it) }
  }

  suspend fun convert(
    taskId: String,
    inputPath: String,
    outputPath: String,
    bitrateKbps: Int,
    durationMs: Long,
    title: String,
    artist: String,
    onProgress: (progress: Double) -> Unit
  ): String = suspendCancellableCoroutine { cont ->
    val inFile = inputPath.removePrefix("file://")
    val outFile = File(outputPath.removePrefix("file://")).apply { parentFile?.mkdirs(); delete() }
    val args = arrayOf(
      "-y", "-i", inFile, "-vn",
      "-codec:a", "libmp3lame", "-b:a", "${bitrateKbps}k",
      "-ar", "44100", "-id3v2_version", "3",
      "-metadata", "title=$title",
      "-metadata", "artist=$artist",
      outFile.absolutePath
    )
    val session = FFmpegKit.executeWithArgumentsAsync(
      args,
      { done ->
        sessions.remove(taskId)
        val rc = done.returnCode
        when {
          ReturnCode.isSuccess(rc) -> { onProgress(1.0); cont.resume(outFile.absolutePath) }
          ReturnCode.isCancel(rc) -> { outFile.delete(); cont.resumeWithException(InterruptedException("CANCELLED")) }
          else -> { outFile.delete(); cont.resumeWithException(IllegalStateException(done.failStackTrace ?: "FFmpeg failed")) }
        }
      },
      { },
      { stats ->
        if (durationMs > 0 && stats.time > 0) {
          onProgress((stats.time.toDouble() / durationMs.toDouble()).coerceIn(0.0, 0.99))
        }
      }
    )
    sessions[taskId] = session.sessionId
    cont.invokeOnCancellation { cancel(taskId); outFile.delete() }
  }
}
