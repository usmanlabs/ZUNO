# ZUNO End-to-End QA & Fix Verification Report

**Report Updated:** 2026-12-28  
**Environment:**
- **Node.js API:** `http://127.0.0.1:3000/api` (`npm run typecheck` passed)
- **Python Worker:** `http://127.0.0.1:8000` (FastAPI + `yt-dlp 2026.12.12` + `ffmpeg`/`ffprobe`, `MAX_DURATION_SECONDS=3600`, `MAX_FILE_SIZE_MB=500`)
- **Frontend:** Expo SDK 58 (`npx tsc --noEmit`, `npx expo lint`, and Android Gradle `:mp3-engine:compileDebugKotlin` passed)
- **Android Device:** Xiaomi Mi Note 10 Lite (`8e721141`, `com.personal.pulsemp3`)

---

## 1. Fixes Implemented & Files Changed

| Issue | Original Behaviour | Fix Implemented | Files Changed |
|---|---|---|---|
| **BUG-1: Invalid audio-only MP4** | When 4K video exceeded `MAX_FILE_SIZE_MB=500`, `yt-dlp` left `.part` behind, picked up the audio-only stream, muxed an audio-only `.mp4`, and marked the job `completed` at 100%. | Added `probe_media_streams()` (`ffprobe`) to verify MP4 inputs have a video stream and final MP4 outputs contain **both** video and audio streams (and MP3 has audio). Added `_has_oversized_part()` and `max-filesize` error mapping to return `413 FILE_TOO_LARGE` and clean up `job_dir`. | `backend/worker/services/ffmpeg_service.py`, `backend/worker/services/download_exec.py`, `backend/worker/utils/errors.py`, `frontend/src/utils/errors.ts` |
| **BUG-3: Playlist/channel timeout** | Playlist & channel URLs ran full `yt-dlp` extraction for 35s and failed with `504 EXTRACTION_TIMEOUT`. | Added immediate YouTube collection detection (`playlist`, `/channel/`, `/c/`, `/user/`, `/@handle/*` except `/@handle/live`, `/watch?list=` without `v=`) in Node API, Python worker, and frontend validator, returning `422 UNSUPPORTED_URL` with exact message `"Playlist and channel downloads aren't supported yet. Please paste a link to a single video instead."` while preserving `watch?v=...&list=...` and `/shorts/<id>`. | `backend/services/platformRules.ts`, `backend/api/src/utils/urlValidation.ts`, `backend/api/src/utils/downloadValidation.ts`, `backend/worker/utils/url_rules.py`, `backend/worker/services/extractor_service.py`, `backend/worker/routes/jobs.py`, `frontend/src/utils/urlValidator.ts`, `frontend/src/utils/errors.ts` |
| **BUG-4: Incorrect quality labels** | `_quality_pixels()` used `min(w, h)`, producing `214p`, `428p`, `640p`, `960p`, `1280p`, `1920p` on ultrawide videos. | Replaced with `_resolve_quality()` using actual `height`, `format_note` tier matching, and aspect-ratio-aware snapping to standard tiers (`144p..2160p`) while preserving actual `height` in `VideoQualityOption.height`. | `backend/worker/services/format_parser.py` |
| **BUG-5: AV1 codec in MP4** | `build_format_spec()` selected `av1` video streams on YouTube, risking playback issues on mid-range Android devices. | Updated `build_format_spec()` to prefer `avc1` (H.264) + `mp4a` (AAC) at the requested tier, with explicit non-H.264 fallback at that same tier (no silent resolution downgrade) when H.264 is unavailable (e.g., 1440p/2160p). | `backend/worker/services/downloader.py` |
| **Network Resume (HTTP Range)** | Interrupted downloads restarted from byte 0; worker/API lacked `Range` forwarding and native client deleted partial files. | Implemented `Range` / `If-Range` / `Accept-Ranges` / `ETag` / `Last-Modified` / `206 Partial Content` / `416` in worker and Node API stream proxy. Updated `MediaDownloader.kt` and `DownloadSupport.kt` to write `.part` + `.part.meta`, resume via `Range: bytes=<offset>-`, validate `Content-Range` & `ETag`/`Last-Modified`, fall back to `200` full restart when unsupported/changed, and delete `.part` on cancel. | `backend/worker/routes/files.py`, `backend/api/src/controllers/fileController.ts`, `frontend/modules/mp3-engine/android/src/main/java/expo/modules/mp3engine/DownloadSupport.kt`, `frontend/modules/mp3-engine/android/src/main/java/expo/modules/mp3engine/MediaDownloader.kt`, `frontend/src/services/remoteFileSaver.ts` |

---

## 2. Fix Verification & Regression Results

| Test Case | Status | Expected | Actual | Evidence |
|---|---|---|---|---|
| **BUG-3:** Public playlist URL | PASS | `422 UNSUPPORTED_URL` (<1s) with exact message | `422 UNSUPPORTED_URL` in `0.012s` with exact message | `POST /api/extract` |
| **BUG-3:** Channel videos (`/@YouTube/videos`) | PASS | `422 UNSUPPORTED_URL` (<1s) with exact message | `422 UNSUPPORTED_URL` in `0.001s` with exact message | `POST /api/extract` |
| **BUG-3:** Channel Shorts (`/@YouTube/shorts`) | PASS | `422 UNSUPPORTED_URL` (<1s) with exact message | `422 UNSUPPORTED_URL` in `0.001s` with exact message | `POST /api/extract` |
| **BUG-3:** Channel streams (`/@YouTube/streams`) | PASS | `422 UNSUPPORTED_URL` (<1s) with exact message | `422 UNSUPPORTED_URL` in `0.001s` with exact message | `POST /api/extract` |
| **BUG-3:** YouTube Music playlist | PASS | `422 UNSUPPORTED_URL` (<1s) with exact message | `422 UNSUPPORTED_URL` in `0.001s` with exact message | `POST /api/extract` |
| **BUG-3:** Normal video (`jNQXAC9IVRw`) | PASS | `200 OK` | `200 OK` in `8.68s` | `POST /api/extract` |
| **BUG-3:** Single video + `&list=...` | PASS | `200 OK` single video | `200 OK` in `7.112s` | `POST /api/extract` |
| **BUG-3:** Individual Shorts (`/shorts/jNQXAC9IVRw`) | PASS | `200 OK` | `200 OK` in `7.104s` | `POST /api/extract` |
| **BUG-4:** Standard 16:9 4K (`LXb3EKWsInQ`) | PASS | `144p..2160p` | `["144p","240p","360p","480p","720p","1080p","1440p","2160p"]` | `POST /api/extract` `200` |
| **BUG-4:** Ultrawide 4K (`8Z1eMy2FoX4`) | PASS | Standard labels + actual heights | `144p`(128), `240p`(214), `360p`(320), `480p`(428), `720p`(640), `1080p`(960), `1440p`(1280), `2160p`(1920) | `POST /api/extract` `200` |
| **BUG-5:** MP4 240p (`jNQXAC9IVRw`) | PASS | `h264` + `aac` at `320x240` | `h264` + `aac`, `320x240`, `744,413` bytes | Job `b7e58eb760354a37` (`ffprobe`) |
| **BUG-5:** MP4 360p (`LXb3EKWsInQ`) | PASS | `h264` + `aac` at `640x360` | `h264` + `aac`, `640x360`, `17,796,035` bytes | Job `a75ab48121df4368` (`ffprobe`) |
| **BUG-5:** MP4 480p (`LXb3EKWsInQ`) | PASS | `h264` + `aac` at `854x480` | `h264` + `aac`, `854x480`, `27,217,804` bytes | Job `c3a1c272e10e4598` (`ffprobe`) |
| **BUG-5:** MP4 720p (`LXb3EKWsInQ`) | PASS | `h264` + `aac` at `1280x720` | `h264` + `aac`, `1280x720`, `99,492,737` bytes | Job `289d77e00efe4cde` (`ffprobe`) |
| **BUG-5:** MP4 1080p (`LXb3EKWsInQ`) | PASS | `h264` + `aac` at `1920x1080` | `h264` + `aac`, `1920x1080`, `171,219,215` bytes | Job `eaa9825b55494ea7` (`ffprobe`) |
| **BUG-5:** MP4 1440p fallback (`8Z1eMy2FoX4`) | PASS | Safe non-H.264 fallback at 1440p (no downgrade) | `av1` + `aac`, `2560x1280`, `89,418,595` bytes | Job `86ac62ed9b104456` (`ffprobe`) |
| **BUG-1:** MP4 2160p <500MB (`8Z1eMy2FoX4`) | PASS | Valid 4K MP4 with video + audio | `av1` + `aac`, `3840x1920`, `178,069,127` bytes | Job `309d0259af7d43bf` (`ffprobe`) |
| **BUG-1:** MP4 2160p >500MB (`LXb3EKWsInQ`) | PASS | Fail with `FILE_TOO_LARGE`, `fileReady: false`, clean temp dir | `status: "failed"`, `progress: 75`, `fileReady: false`, `error.code: "FILE_TOO_LARGE"`, `tmpDirExists: false` | Job `de398eb48a7e481c` |
| **Resume:** Range `206` + `If-Range` + SHA-256 | PASS | Resume from byte `2097152`, exact SHA-256 match | `206 Partial Content`, `Content-Range: bytes 2097152-17796034/17796035`, `combinedBytes == 17796035`, `shaMatch: true` | Job `a75ab48121df4368` |
| **Resume:** Stale `If-Range` fallback | PASS | Restart from 0 with `200 OK` | Returned `200 OK` | `/api/file/a75ab48121df4368/stream` |
| **Resume:** Invalid `Range` | PASS | `416 Range Not Satisfiable` | Returned `416` | `/api/file/a75ab48121df4368/stream` |
| **Regression:** MP3 128/192/320 kbps | PASS | Valid MP3s at 128k, 192k, 320k | `128000`, `192000`, `320000` bps (`ffprobe`), `306,032` / `459,005` / `764,951` bytes | Jobs `a7264df286214532`, `26bba5ad597144d0`, `f9915e56037b4999` |
| **Regression:** Static & Android Kotlin compile | PASS | Zero errors | `npm run typecheck`, `compileall`, `tsc --noEmit`, `expo lint`, `:mp3-engine:compileDebugKotlin` all exit `0` | Gradle `BUILD SUCCESSFUL in 21s` |
| **Android Live UI Resume:** End-to-end APK tap | NOT TESTED | Resume on physical Android device UI | Kotlin module compiled (`compileDebugKotlin`), but full APK was not rebuilt/reinstalled onto `8e721141` to execute live UI network toggle | Requires `npx expo run:android` |

---

## 3. Representative `ffprobe` & Network Resume Evidence

### `ffprobe` Stream Output (MP4 1080p H.264 — Job `eaa9825b55494ea7`)
```json
{
  "format_name": "mov,mp4,m4a,3gp,3g2,mj2",
  "size": "171219215",
  "bit_rate": "4364484",
  "streams": [
    {"codec_type": "video", "codec_name": "h264", "width": 1920, "height": 1080, "bit_rate": "4225043"},
    {"codec_type": "audio", "codec_name": "aac", "width": null, "height": null, "bit_rate": "127999"}
  ]
}
```

### `ffprobe` Stream Output (MP4 1440p Non-H.264 Fallback — Job `86ac62ed9b104456`)
```json
[
  {"codec_name": "av1", "codec_type": "video", "width": 2560, "height": 1280},
  {"codec_name": "aac", "codec_type": "audio"}
]
```

### HTTP Range Resume Evidence (Job `a75ab48121df4368` — 17,796,035 bytes)
- **Initial `GET` headers:** `Accept-Ranges: bytes`, `ETag: "94672e1f6a9f243e7a0c"`, `Last-Modified: Mon, 28 Dec 2026 12:21:31 GMT`
- **Partial read before simulated drop:** `2,097,152` bytes
- **Resume request:** `Range: bytes=2097152-`, `If-Range: "94672e1f6a9f243e7a0c"`
- **Resume response:** `HTTP 206`, `Content-Range: bytes 2097152-17796034/17796035`, `Content-Length: 15698883`
- **Integrity:** `refSha256 == combinedSha256 == 48b0abeff03408cfc846d2753abaa85789133d88f5080631b66d801d55584297`

---

## 4. Remaining Limitations

1. **BUG-2 (`ignore_no_formats_error: True`)** from the initial QA audit was outside the 5 requested fixes and remains in `backend/worker/extractors/base.py` (deleted/private/age-restricted errors still surface as `422 NO_FORMATS`).
2. **Android APK Rebuild:** `MediaDownloader.kt` and `DownloadSupport.kt` compiled cleanly via `:mp3-engine:compileDebugKotlin`, but the physical device `8e721141` still runs the previously installed APK until `npx expo run:android` is executed.
3. **Worker In-Memory `JobStore`:** If the Python worker restarts mid-download, `jobId`s are lost (`404 JOB_NOT_FOUND`), so resume across worker restarts is not supported.
