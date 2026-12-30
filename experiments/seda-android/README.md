# AYSUN (SEDA) Android ONNX loading proof-of-concept

This is a **separate experimental APK**, not part of the reader app. The model is technically published as SEDA TTS; the reader app's chosen display name for this voice engine is **AYSUN**. It is intentionally limited to arm64-v8a and Android API 28+.

## What this stage proves

- The Android app can include the official ONNX Runtime Java package.
- The user can select the three AYSUN model files through Android's document picker.
- ONNX Runtime can open BERT, encoder and decoder sessions and report their input/output names.

It does **not** synthesize speech yet. Tokenizer/normalizer parity, tensor construction, waveform comparison, PCM playback, memory and speed are later gates.

## Build

From this directory, with JDK 17+ and Android SDK platform 35 installed:

```sh
gradle assembleDebug
```

The dependency is the official Maven Central artifact:
`com.microsoft.onnxruntime:onnxruntime-android:1.32.0`.

The APK is arm64-only to avoid packaging unused CPU architectures. ONNX Runtime itself is still a sizeable dependency; this is why it is isolated from the production reader APK.

## Model files

Download the following files from the official AYSUN model source (published model name: SEDA TTS v0.1):

- `bert.onnx` (about 117 MB)
- `encoder.onnx` (about 29 MB)
- `decoder.onnx` (about 48 MB)

Also required for a future speech-generation stage, but not loaded by this session-only test:

- `tokenizer.json`
- `config.json`

Sources:

- https://huggingface.co/atasoglu/seda-tts-v0.1
- https://github.com/atasoglu/seda

License notes: the TTS model files (`encoder.onnx`, `decoder.onnx`, `config.json`) are Apache-2.0. The BERT model and tokenizer are MIT. Preserve upstream attribution and license notices when redistributing. Do not commit model weights to Git.

## Target-device test

Run on the Huawei P20 Pro / Android 10 and record:
- whether all three sessions open;
- time to first successful load;
- whether the app is killed or reports an out-of-memory error;
- input/output names shown by the test screen.

A successful load is only a prerequisite, not proof that speech generation will be fast enough.
