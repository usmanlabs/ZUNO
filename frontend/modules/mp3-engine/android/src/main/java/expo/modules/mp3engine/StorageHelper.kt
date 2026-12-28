package expo.modules.mp3engine

import android.content.Context
import android.os.StatFs

object StorageHelper {
  fun getFreeBytes(context: Context): Long {
    val stat = StatFs(context.filesDir.absolutePath)
    return stat.availableBlocksLong * stat.blockSizeLong
  }
}
