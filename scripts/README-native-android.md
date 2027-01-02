# Native Android TTS

This folder contains source templates copied into the Capacitor-generated Android project by `scripts/install-native-android.mjs`.

## Playback behavior

- The native service uses Android's installed TextToSpeech engine. Turkish voice/data availability and pronunciation depend on the device's installed TTS engine and language data.
- A `mediaPlayback` foreground service owns the speech queue, continues while the screen is off, and exposes MediaStyle notification controls for pause, resume, and stop.
- The bridge submits the remaining book text in bounded batches. The service advances paragraph-by-paragraph and splits long text to fit Android TTS input limits.
- Progress is reported to the WebView while it is alive. The service queue itself is held in memory; recovery after Android kills the app/service process is not implemented.
- The notification's stop (X) action ends the current service session and removes its notification. To start again after stop, reopen the book from **Kitaplığım** and press play. The saved book and reading position are stored separately by the local library.

## Verification

- GitHub Actions run [52798775951](https://github.com/Mehmetozturkedb/ai-book-reader/actions/runs/52798775951) passed JavaScript syntax checks, existing unit tests, Capacitor Android generation, native plugin installation, and debug APK assembly.
- Physical-device smoke test completed on Huawei P20 Pro / Android 10 on 2026-12-30:
  - playback continued after the screen was turned off;
  - notification pause and resume controls worked;
  - stop removed the playback notification and stopped speech;
  - after closing and reopening the app, the previously saved book remained in **Kitaplığım** and reopened at the saved reading position;
  - playback could be started again from that position.
- A 15–20 minute uninterrupted screen-off playback test is still pending. This is needed before calling long-duration playback verified.

## Known limitations / follow-up

- This is a debug APK, not a signed release APK.
- The native voice picker is not yet mapped to individual Android voice names; native playback requests `tr-TR` and uses the installed engine's available/default Turkish voice.
- Android 13+ notification permission behavior has not been device-tested. If notification permission is denied, Android may limit the notification's visibility in the notification drawer even though foreground-service behavior is managed by the OS.
- Audio-focus interruptions (calls, other media), process-death recovery, and extended-duration stability still need dedicated testing.
- No book file is uploaded. No paid API, subscription, hosted service, or paid trial is used.
- The generated Android project is build output and is not committed.

## Launcher icon

- The wooden open-book artwork is packaged locally as a WebP asset; no network fetch or paid service is used at build time.
- `scripts/install-native-android.mjs` decodes the checked-in Base64 WebP assets into Android's `mipmap-nodpi` and adaptive-icon foreground resources.
- The adaptive foreground is scaled inward to respect Android's launcher safe area. The app icon is independent from the launch splash; the splash logo is intentionally omitted while the empty-bookshelf logo remains unchanged.
