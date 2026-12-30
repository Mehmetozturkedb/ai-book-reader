# Native Android TTS scaffold

This folder is a source template copied into the Capacitor-generated Android project by `scripts/install-native-android.mjs`.

- The native service uses Android's installed TextToSpeech engine; Turkish voice/data availability depends on the device.
- A media-playback foreground service and public MediaStyle notification expose lock-screen controls.
- This initial bridge speaks one paragraph per request. Full-book queue ownership and progress synchronization are follow-up work; do not claim continuous multi-paragraph lock-screen reading until that is implemented and physically tested.
- No book file is uploaded. No paid API or hosted service is used.
- The generated Android project is build output and is not committed.
