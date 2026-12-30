# Expressive Turkish TTS: Android feasibility and integration plan

**Status:** Research decision record. No TTS model or runtime is bundled by this document.

## Product quality target

Use ElevenReader / Eleven v4 as a listening-quality benchmark, not as a dependency and not as a voice to clone. The app should aim for context-sensitive emotion, natural Turkish stress and question intonation, varied pacing, meaningful pauses, paragraph-level prosody, and a consistent narrator across long books. All generated speech must be identified as AI-generated.

The app remains 0 TL: no paid API, subscription, trial, hosted inference endpoint, or card-required service.

## Candidate assessment

### First Android proof-of-concept: SEDA TTS v0.1

- Model card: https://huggingface.co/atasoglu/seda-tts-v0.1
- Source: https://github.com/atasoglu/seda
- License: Apache-2.0.
- Turkish synthetic voice: one mature, slightly husky female voice.
- Emotion: eight normal emotions (neutral, calm, happy, sad, angry, fearful, disgusted, surprised); whisper style supports neutral, calm, sad and fearful.
- With no explicit emotion, the model card says it infers emotion from text. Explicit emotion should agree with the sentence meaning.
- 194 MB of FP32 ONNX model files (encoder, decoder, Turkish BERT, tokenizer/config).
- Output: mono 22,050 Hz float audio.
- The VITS model handles up to 120 characters per text piece. The documented `stream` method decodes in short windows; this is not a fully autoregressive streaming TTS model.
- The model card reports 80–150 ms to first audio and about 4.5× real-time on one CPU thread. These are author-reported measurements, not Android or Huawei P20 Pro benchmarks. The Python process reportedly peaks around 350 MB; Android runtime memory may differ.
- Official Python package is not an Android SDK. The Java/Kotlin inference path, tokenizer/normalizer, emotion conditioning and audio windowing need to be ported or reimplemented.

### Second candidate: SESLEN TTS

- Source: https://github.com/seslen-tr/seslen-tts
- Model: https://huggingface.co/seslen-tr/seslen-tts
- Code license MIT; model weights and voices CC BY-SA 4.0. Attribution and share-alike requirements must be honored if weights/derivatives are redistributed.
- 16 designed Turkish voices, nine emotion modes, Turkish lexical stress, question intonation, optional sentence-level automatic emotion and paragraph prosody.
- Current Hugging Face model tree totals about 686 MB: `metin.onnx` ~78 MB, `ses.onnx` ~247 MB, and optional `denetim.onnx` ~356 MB plus small metadata/style files. The optional pronunciation self-check model is a separate large download.
- The package README's headline ~330 MB figure does not include all currently listed model files; do not use that headline as the app's download estimate.
- Published CPU performance is measured on a laptop, not this Android phone. The package targets Python on Windows/Linux/macOS, not Android.
- Strong expressive feature set, but larger footprint and more moving parts make it the second candidate for device testing.

### Not selected as the initial path

- Enpe AI TTS and EMA Lightning remain secondary baselines. Their published feature set currently appears less aligned with the expressive benchmark than SEDA/SESLEN.
- Cloud or unofficial proxy voices are not production dependencies.

## Proposed Android architecture

The existing `NativeTtsService` currently delegates speech generation to Android `TextToSpeech`. Preserve this stable path as the fallback.

For an optional expressive engine, introduce an engine boundary rather than replacing the current service outright:

1. `SpeechEngine` contract: initialize, synthesize next text segment, pause, resume, stop, release, report readiness/errors.
2. `AndroidSystemSpeechEngine`: adapter around the current Android `TextToSpeech` implementation; must retain existing behavior.
3. `SedaOnnxSpeechEngine`: separate native implementation using ONNX Runtime Android Java API and the SEDA model files. It must not depend on Python, a server, or a WebView audio context.
4. Keep all synthesis and playback inside the existing foreground `NativeTtsService`, so the notification controls, screen-off playback and media session remain authoritative.
5. Use a bounded producer/consumer queue: synthesize the next short segment while the current PCM segment plays. Never synthesize an entire book into RAM.
6. For SEDA, normalize text and split at sentence boundaries into pieces no longer than the model's documented 120-character limit. Preserve original paragraph/sentence offsets for the reader UI.
7. Feed generated mono PCM to a native audio output path (e.g. `AudioTrack`) with correct buffering, sample rate, audio focus, pause/resume and stop semantics. Do not route the final audio through browser `speechSynthesis`.
8. Start with sentence-level highlighting based on segment playback. Exact word-level timing requires a separately verified alignment source; do not pretend generated waveform duration alone provides word timestamps.
9. Download model assets only after the user chooses the optional engine, show exact size and storage needs, verify checksums, keep the download resumable, and allow deletion. The system TTS fallback must work without model files or internet.
10. Do not add model files to the APK or Git repository. Model license and attribution must be shown in an in-app credits screen before release.

## Required Huawei P20 Pro / Android 10 test gate

No engine becomes the default until it passes on the physical target device.

- Model download size, resume and checksum verification.
- Cold-start and warm-start initialization time.
- Peak app RAM while model is loaded and while audio is being generated.
- CPU load, battery drain and thermal behavior over a 30-minute and 3-hour session.
- Turkish pronunciation: ı/i, ğ, ş, ç, ö, ü; proper names, numbers, abbreviations and punctuation.
- Expressiveness: neutral narration, sadness, joy, anger, fear, questions, dialogue, whisper and paragraph transitions.
- No audible gaps or stutter during synthesis/playback handoff.
- Screen-off playback, notification pause/resume/stop, phone call/audio focus interruption and recovery.
- Sentence highlight and elapsed/remaining time remain synchronized.
- Memory pressure or model failure falls back cleanly to Android system TTS without losing book position.

## Decision

Proceed with a small SEDA Android proof-of-concept first, but only after inspecting the exact ONNX input/output tensor contract and tokenizer/normalizer implementation. Do not yet add ONNX Runtime or download model weights in the main application. If SEDA cannot meet voice quality or performance on the Huawei, test SESLEN's smaller inference configuration only if a valid configuration exists; otherwise retain system TTS and investigate a lighter expressive model.

## Research references

- SEDA model card: https://huggingface.co/atasoglu/seda-tts-v0.1
- SEDA implementation: https://github.com/atasoglu/seda
- SESLEN implementation: https://github.com/seslen-tr/seslen-tts
- SESLEN model files: https://huggingface.co/seslen-tr/seslen-tts/tree/main
- ONNX Runtime Android mobile guidance: https://onnxruntime.ai/docs/tutorials/mobile/
- ONNX Runtime Android NNAPI guidance: https://onnxruntime.ai/docs/execution-providers/NNAPI-ExecutionProvider.html
