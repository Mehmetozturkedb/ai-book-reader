# Native Android TTS scaffold

This folder is a source template copied into the Capacitor-generated Android project by `scripts/install-native-android.mjs`.

- The native service uses Android's installed TextToSpeech engine; Turkish voice/data availability depends on the device.
- A media-playback foreground service and public MediaStyle notification expose lock-screen controls.
- The bridge submits the remaining book text in bounded batches. The native foreground service owns the queue, advances paragraph-by-paragraph, splits long text to fit Android TTS limits, and reports progress when the WebView is available. The queue currently lives in service memory; process-death recovery and physical-device verification remain outstanding.
- No book file is uploaded. No paid API or hosted service is used.
- The generated Android project is build output and is not committed.
