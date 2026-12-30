# SEDA Android ONNX loading proof-of-concept

This is a **separate experimental APK**, not part of the reader app. It is intentionally limited to arm64-v8a (the target device family) and Android API 28+.

## What this stage proves

- The Android app can include the official ONNX Runtime Java package.
- The user can select the three SEDA model files through Android's document picker.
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

Obtain the SEDA v0.1 files only from the upstream project/model repository and review its Apache-2.0 notices:

- https://huggingface.co/atasoglu/seda-tts-v0.1
- https://github.com/atasoglu/seda

Select the BERT, encoder and decoder ONNX files separately in the test app. Do not commit model weights to Git. Keep the app on a charger for first-load tests and close other apps if Android reports memory pressure.

## Target-device test

Run on the Huawei P20 Pro / Android 10 and record:
- whether all three sessions open;
- time to first successful load;
- whether the app is killed or reports an out-of-memory error;
- input/output names shown by the test screen.

A successful load is only a prerequisite, not proof that speech generation will be fast enough.
