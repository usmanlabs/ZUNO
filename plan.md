# Build a Personal Video & Audio Downloader

Build a personal Android application that downloads videos and audio from YouTube, Instagram, and other supported platforms, with MP3/MP4 formats and different quality options.

Prioritize simplicity, clean architecture, maintainability, and zero-cost deployment.

## 1. Monorepo Structure

Use ONE GitHub repository with two separate main folders:

```text
media-downloader/
├── frontend/
│   ├── app/
│   ├── src/
│   ├── assets/
│   ├── app.json
│   └── package.json
│
├── backend/
│   ├── api/
│   ├── worker/
│   ├── services/
│   ├── config/
│   ├── requirements.txt
│   └── package.json
│
├── README.md
└── .gitignore
```

Keep frontend and backend independent, with separate dependencies, configurations, and setup instructions.

## 2. Frontend — Android

Use:
- React Native
- Expo
- TypeScript
- Expo Router

Features:
- Simple URL input screen.
- Paste URL from clipboard.
- Detect platform automatically.
- Fetch available video/audio formats.
- MP3 and MP4 format selection.
- Video quality selection (360p, 480p, 720p, 1080p, etc., when available).
- MP3 quality selection (128, 192, 320 kbps).
- Download progress.
- Cancel and retry downloads.
- Download history.
- Built-in audio player.
- Save files directly to Android Music or Downloads.
- Handle errors with clear messages.

Keep the interface modern, minimal, and easy to navigate.

## 3. Backend

Use:
- Node.js + Express for REST APIs.
- Python for media extraction and downloading.
- yt-dlp for supported platform extraction.
- FFmpeg for audio extraction, conversion, and video processing.
- Redis + BullMQ only if genuinely needed.

Responsibilities:

**Node.js API**
- Validate URLs.
- Create download jobs.
- Communicate with the Python worker.
- Return job IDs.
- Provide download progress and status.
- Provide completed file information.

**Python Worker**
- Extract available media formats.
- Download selected formats.
- Extract audio into MP3.
- Process videos into selected qualities.
- Report progress.
- Handle failures and clean temporary files.

Keep platform extraction logic separate so additional platforms can be supported easily. Handle unsupported URLs and platform changes gracefully.

## 4. API Endpoints

Implement:

- `POST /api/extract` — Fetch available formats and media information.
- `POST /api/download` — Start a download.
- `GET /api/download/:id` — Get download status and progress.
- `POST /api/download/:id/cancel` — Cancel a download.
- `GET /api/file/:id` — Retrieve completed file information or download URL.

Use consistent JSON responses, proper HTTP status codes, and centralized error handling.

## 5. Deployment — Free Tiers

Use this deployment architecture:

- **Vercel:** Node.js backend API.
- **Railway:** Python worker running yt-dlp and FFmpeg.
- **Free cloud storage:** Temporarily store completed media files.
- **Android:** Install the generated APK directly.

Keep deployment configuration separate from application code. Avoid paid services and design around free-tier resource limits.

## 6. Strict Code Quality Rules

These are mandatory:

1. No source-code file should exceed 80 lines.
2. Every file should have one clear responsibility.
3. Keep routes, controllers, services, utilities, and configuration separate.
4. Use simple, readable, human-written code.
5. Avoid unnecessary abstractions and overengineering.
6. Use descriptive naming.
7. Avoid duplicate logic.
8. Use TypeScript types and Python type hints.
9. Keep secrets in environment variables.
10. Include `.env.example` files.
11. Avoid unnecessary dependencies.
12. Never create meaningless tiny files just to satisfy the 80-line limit.

The 80-line limit excludes generated files, lockfiles, and dependency manifests.

## 7. Reliability

Handle:
- Invalid and unsupported URLs.
- Unavailable videos.
- Network failures.
- Worker crashes.
- Failed conversions.
- Cancelled downloads.
- Expired file links.
- Storage limitations.
- Duplicate download requests.
- Platform extraction failures.

Ensure temporary files are cleaned up automatically.

## 8. Development Approach

Build incrementally:

1. Inspect requirements and propose the architecture.
2. Create the monorepo and folder structure.
3. Set up frontend and backend independently.
4. Implement extraction and format detection.
5. Implement the download worker.
6. Implement FFmpeg processing.
7. Build the frontend screens.
8. Connect frontend and backend.
9. Implement local file saving and download history.
10. Test the complete workflow and edge cases.
11. Configure Vercel and Railway deployment.
12. Document local setup and deployment.

After every stage, run tests, fix errors, and verify the 80-line limit.

## 9. Final Instructions

- This is a personal Android application.
- Keep everything as simple as possible.
- No paid APIs, subscriptions, or mandatory paid services.
- No unnecessary authentication or database.
- Do not introduce Redis unless needed.
- Do not overcomplicate the architecture.
- Do not generate the entire application in one step.
- Do not claim features work without testing them.
- Prioritize working functionality over unnecessary features.

**First, analyze the requirements and present the proposed architecture, folder structure, dependencies, and implementation plan. Do not start coding until the plan is presented.**