# Expressive Turkish TTS: Android feasibility and integration plan

**Status:** Research decision record. No TTS model or runtime is bundled by this document.

## Product quality target

Use ElevenReader / Eleven v4 as a listening-quality benchmark, not as a dependency and not as a voice to clone. The app should aim for context-sensitive emotion, natural Turkish stress and question intonation, varied pacing, meaningful pauses, paragraph-level prosody, and a consistent narrator across long books. All generated speech must be identified as AI-generated.

The app remains 0 TL: no paid API, subscription, trial, hosted inference endpoint, or card-required service.

## Voice discovery and preview UX

The install package must stay small. Voice weights are optional assets and must never be bundled in the APK or checked into Git.

1. Add a **Voice Library** screen with voice cards, language, voice character, expressive styles, exact package size, license/attribution, and online/offline availability.
2. Before any model download, let the user play short, pre-generated sample clips over the internet. Samples should demonstrate the same fixed Turkish passage in neutral narration and available emotional styles, so voices can be compared fairly.
3. Preview clips are static audio assets, not live inference. Host only openly licensed/generated samples on a stable, genuinely free static host; keep the sample files small and cache them temporarily. If a reliable free host is unavailable, ship a tiny set of samples in a separate optional preview-assets download rather than adding a paid dependency.
4. Clearly distinguish **Sample preview** from **My text preview**. A static sample cannot promise how a user's own paragraph will sound.
5. Do not offer cloud synthesis of arbitrary user text unless a stable provider explicitly permits the use, provides a sufficient free allowance, and requires no payment card. No unofficial proxies, scraping, or hidden API keys in the app. If no such provider exists, state that custom-text live preview is unavailable before model download; let users preview the fixed samples instead.
6. After preview, the user can choose **Download voice pack**. Show total download size, required free storage, license, and whether the voice works offline. Download only required model files; exclude optional large auxiliary models unless a feature actually needs them.
7. Downloads must support progress, pause/resume, retry, checksum verification, and deletion. Store assets in app-private storage and retain them across app updates. A model download must never be required to install or launch the reader.
8. The existing Android system TTS remains available as the built-in fallback when no voice pack is installed, when the phone is offline, or when a model fails.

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
- Relevant male voices: **Ege** (young male, deep and warm), **Serdar** (mature male, authoritative but friendly), and **Hasan** (elderly, wise-grandfather character). Ege is the closest published voice description to the user's preferred deep/warm male character; this is a candidate, not a confirmed match to ElevenLabs Fatih/Brian.
- Required inference assets are approximately 325 MB: `metin.onnx` ~78 MB, `ses.onnx` ~247 MB, `stiller.npz` ~184 KB, plus small JSON/config files. `denetim.onnx` (~356 MB) is an optional pronunciation self-check model and must not be included in the normal voice pack. The full repository is ~686 MB only when that optional model is counted.
- The repository also provides pre-generated voice samples in `ornekler/*.wav`; the Ege, Serdar and Hasan clips are each roughly 245–313 KB. These can power small online sample previews before any model download, subject to retaining the model's AI disclosure and license notices.
- Published CPU performance is measured on a laptop, not this Android phone. The package targets Python on Windows/Linux/macOS, not Android.
- Strong multi-voice expressive candidate; larger than SEDA but offers the male voice range and sample clips needed for the Voice Library. Keep it as the main multi-voice comparison candidate.

### Not selected as the initial path

- Enpe AI TTS and EMA Lightning remain secondary baselines. Their published feature set currently appears less aligned with the expressive benchmark than SEDA/SESLEN.
- Cloud or unofficial proxy voices are not production dependencies.

## Proposed Android architecture

The existing `NativeTtsService` currently delegates speech generation to Android `TextToSpeech`. Preserve this stable path as the fallback.

For an optional expressive engine, introduce an engine boundary rather than replacing the current service outright:

1. `SpeechEngine` contract: initialize, synthesize next text segment, pause, resume, stop, release, report readiness/errors.
2. `AndroidSystemSpeechEngine`: adapter around the current Android `TextToSpeech` implementation; must retain existing behavior.
3. `SedaOnnxSpeechEngine`: separate native implementation using ONNX Runtime Android Java API and the SEDA model files. It must not depend on Python, a server, or a WebView audio context.
4. `SeslenOnnxSpeechEngine` (later comparison): separate optional implementation for the Ege/Serdar/Hasan and other multi-voice catalogue. Do not download its optional `denetim.onnx` unless on-device pronunciation self-check is explicitly implemented and needed.
5. Keep all synthesis and playback inside the existing foreground `NativeTtsService`, so the notification controls, screen-off playback and media session remain authoritative.
6. Use a bounded producer/consumer queue: synthesize the next short segment while the current PCM segment plays. Never synthesize an entire book into RAM.
7. For SEDA, normalize text and split at sentence boundaries into pieces no longer than the model's documented 120-character limit. Preserve original paragraph/sentence offsets for the reader UI.
8. Feed generated mono PCM to a native audio output path (e.g. `AudioTrack`) with correct buffering, sample rate, audio focus, pause/resume and stop semantics. Do not route the final audio through browser `speechSynthesis`.
9. Start with sentence-level highlighting based on segment playback. Exact word-level timing requires a separately verified alignment source; do not pretend generated waveform duration alone provides word timestamps.
10. Download model assets only after the user chooses the optional engine, show exact size and storage needs, verify checksums, keep the download resumable, and allow deletion. The system TTS fallback must work without model files or internet.
11. Do not add model files to the APK or Git repository. Model license and attribution must be shown in an in-app credits screen before release.

## SEDA ONNX contract inspection (source-code review)

The upstream implementation was inspected at `src/sedalib/tts.py`. This confirms a Java implementation is technically plausible without embedding Python, but it is a real port rather than a drop-in library.

- Required files are `config.json`, `tokenizer.json`, `bert.onnx`, `encoder.onnx`, and `decoder.onnx`.
- BERT session inputs: `input_ids`, `attention_mask`, `token_type_ids`; output token embeddings are mapped back to characters using tokenizer offsets.
- Text preparation inserts a blank symbol between each character and aligns BERT features to the character sequence. The symbol table and Unicode normalization must match the model exactly.
- Acoustic encoder inputs: `x`, `x_lengths`, `bert`, `sdp_noise`, `length_scale`, `sid`, `eid`, `stid`. Its outputs are prior mean, prior log-variance and conditioning vector (`m_p`, `logs_p`, `g`).
- A seeded random-noise tensor is combined with the encoder outputs before decoding. Emotion/style/speaker IDs and defaults come from `config.json`; the auto-emotion ID is a real model input, not a separate cloud classifier.
- Decoder inputs: `z_p` and `g`; decoder output is mono waveform samples. The Python implementation uses overlapping context windows (24 frames) while decoding to avoid audible seams.
- Text normalization expands Turkish numbers, dates, times, currency and abbreviations before symbol mapping. The official implementation uses `normalizer-tr` and Hugging Face `tokenizers`; Android equivalents or a small compatible normalizer/tokenizer port must be tested against golden inputs.
- Sentence splitting keeps pieces at or below 120 characters, groups short sentences where possible, and inserts a short pause after sentence-ending punctuation. We should preserve source offsets before normalization so the app can highlight the original book text.

**Implementation implication:** The first proof-of-concept should be a native Android test harness that loads only the three ONNX sessions and a small local test corpus, synthesizes a few short sentences, and writes/plays PCM. It should not yet alter the production reader service. Compare Java tensor outputs against upstream Python reference WAVs on the same exact text, speaker, emotion and seed before attempting foreground-service integration.

## Android runtime feasibility (official ONNX Runtime guidance)

The Android integration path is supported by ONNX Runtime's official Java/Kotlin package; it is not limited to Python or desktop runtimes.

- The official mobile guide identifies `onnxruntime-android` for Android Java/C/C++ and says CPU is available on all targets. Android additionally offers NNAPI and XNNPACK execution providers.
- The compatibility page lists Android API 28 as tested and API 21+ as potentially compatible. The target Huawei Android 10 device is API 29, so the OS version is within the documented compatibility range; this does not establish performance for this particular model/device.
- NNAPI requires Android 8.1 (API 27) or newer, so Android 10 meets the OS requirement. Actual acceleration depends on the model's operators and the device's available NNAPI drivers; unsupported nodes may fall back and can reduce performance.
- SEDA's released ONNX files are FP32 (not quantized). The ONNX Runtime mobile guide recommends starting with XNNPACK for non-quantized models; therefore use XNNPACK as the first performance candidate, retain plain CPU as the correctness/baseline comparison, and test NNAPI separately afterward. XNNPACK and NNAPI are available execution-provider options in the Android package. Do not assume NNAPI is faster.
- SEDA's upstream Python implementation creates three independent ONNX sessions (BERT, acoustic encoder, decoder) and sets one intra-op thread plus one inter-op thread. The Android port must reproduce this bounded-thread baseline and compare outputs against the upstream reference before audio quality/performance tuning.
- The model's 194 MB disk footprint is not its peak RAM requirement. Loading three sessions, tokenizer data, intermediate tensors and audio buffers can consume substantially more memory. Measure actual peak memory on the phone; do not infer it from download size or the upstream Python process.
- The current app's Android plugin installation script generates the Android project and copies native Java sources. Any ONNX dependency for the first experiment must live in a separate experimental build/branch, not in the production install script or stable reader APK until the model is proven.

**POC order:** (1) verify ONNX Runtime Android can load each SEDA model file on API 29; (2) verify tokenizer/normalizer parity using a small fixed Turkish corpus; (3) compare BERT/encoder/decoder tensors or final waveform against upstream Python outputs; (4) synthesize one short sentence to PCM; (5) compare plain CPU, XNNPACK and NNAPI on identical inputs; (6) measure cold/warm initialization, peak RAM, real-time factor, CPU and thermal behavior. Since the released model is FP32, XNNPACK is the first performance candidate; CPU remains the reference baseline. Only after these gates pass should we integrate the engine boundary with the foreground playback service.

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

Proceed with a small SEDA Android proof-of-concept first, but only after inspecting the exact ONNX input/output tensor contract and tokenizer/normalizer implementation. In parallel, use SESLEN's small pre-generated Ege, Serdar and Hasan clips as candidate online previews; no model download is needed to listen to these samples. The normal SESLEN offline pack estimate is about 325 MB, excluding its optional 356 MB pronunciation self-check model. Do not yet add ONNX Runtime or download model weights in the main application. Compare SEDA's expressive female voice with SESLEN's male/female catalogue and measure both on Huawei before selecting production packs.

## Research references

- SEDA model card: https://huggingface.co/atasoglu/seda-tts-v0.1
- SEDA implementation: https://github.com/atasoglu/seda
- SESLEN implementation: https://github.com/seslen-tr/seslen-tts
- SESLEN model files and voice catalogue: https://huggingface.co/seslen-tr/seslen-tts/tree/main
- SESLEN online voice sample directory: https://huggingface.co/seslen-tr/seslen-tts/tree/main/ornekler
- Ege sample: https://huggingface.co/seslen-tr/seslen-tts/resolve/main/ornekler/ege.wav
- Serdar sample: https://huggingface.co/seslen-tr/seslen-tts/resolve/main/ornekler/serdar.wav
- Hasan sample: https://huggingface.co/seslen-tr/seslen-tts/resolve/main/ornekler/hasan.wav
- ONNX Runtime Android mobile guidance: https://onnxruntime.ai/docs/tutorials/mobile/
- ONNX Runtime Android NNAPI guidance: https://onnxruntime.ai/docs/execution-providers/NNAPI-ExecutionProvider.html
- ONNX Runtime Android XNNPACK guidance: https://onnxruntime.ai/docs/execution-providers/Xnnpack-ExecutionProvider.html
- ONNX Runtime Android compatibility: https://onnxruntime.ai/docs/reference/compatibility
