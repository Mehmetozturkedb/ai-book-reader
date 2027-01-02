(function () {
  const synth = window.speechSynthesis || null;

  class TTSEngine {
    constructor() {
      this.rate = 1.0;
      this.pauseMs = 300;
      this.voiceURI = "";
      this.isPlaying = false;
      this.onStart = null;
      this.onEnd = null;
      this.onError = null;
      this._pauseTimer = null;
      this._activeToken = 0;
      this.isPaused = false;
      this._nativeDone = null;
      this.onBoundary = null;
      this.onNativePause = null;
      this.onNativeResume = null;
      this.onNativeStop = null;
      this.native = window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform() && window.NativeTts ? window.NativeTts : null;
      if (this.native && typeof this.native.addListener === "function") {
        this.native.addListener("playbackEvent", (payload) => {
          const event = payload && payload.event;
          if (event === "started") {
            if (this.onStart) this.onStart();
          } else if (event === "range") {
            if (this._nativeRange) this._nativeRange(Number(payload.rangeStart) || 0, Number(payload.rangeEnd) || 0, Number(payload.completedCount) || 0);
          } else if (event === "paragraphFinished") {
            if (this._nativeProgress) this._nativeProgress(Number(payload.completedCount) || 0);
          } else if (event === "finished") {
            this.isPlaying = false;
            this.isPaused = false;
            const done = this._nativeDone;
            this._nativeDone = null;
            if (done) done();
          } else if (event === "paused") {
            this.isPaused = true;
            if (this.onNativePause) this.onNativePause();
          } else if (event === "resumed") {
            this.isPaused = false;
            if (this.onNativeResume) this.onNativeResume();
          } else if (event === "stopped") {
            this.isPlaying = false;
            this.isPaused = false;
            this._nativeDone = null;
            this._nativeProgress = null;
            this._nativeRange = null;
            if (this.onNativeStop) this.onNativeStop();
          } else if (event === "error") {
            this.isPlaying = false;
            this.isPaused = false;
            this._nativeDone = null;
            if (this.onError) this.onError(new Error("Android ses motoru hata verdi."));
          }
        });
      }
    }

    getVoices() {
      if (!synth) return [];
      return synth.getVoices() || [];
    }

    findVoice() {
      const voices = this.getVoices();
      if (!voices.length) return null;
      if (this.voiceURI) {
        const match = voices.find((v) => v.voiceURI === this.voiceURI);
        if (match) return match;
      }
      const trVoice = voices.find((v) => /tr/i.test(v.lang));
      return trVoice || voices[0];
    }

    stop() {
      this._activeToken++;
      this.isPlaying = false;
      if (this._pauseTimer) {
        clearTimeout(this._pauseTimer);
        this._pauseTimer = null;
      }
      if (this.native) this.native.stop().catch(() => {});
      if (synth) synth.cancel();
      this.isPaused = false;
      // Invalidate every callback from the queue being stopped; stale progress
      // events must not affect a later playback session.
      this._nativeDone = null;
      this._nativeProgress = null;
      this._nativeRange = null;
    }

    pause() {
      if (this.native) {
        this.isPaused = true;
        this.native.pause().catch((error) => { if (this.onError) this.onError(error); });
      } else if (synth && synth.speaking) {
        synth.pause();
      }
    }

    resume() {
      if (this.native) {
        this.native.resume().catch((error) => { if (this.onError) this.onError(error); });
        this.isPaused = false;
      } else if (synth && synth.paused && synth.speaking) {
        synth.resume();
      }
    }

    async speakQueue(paragraphs, onProgress, onDone, onRange) {
      if (!this.native) throw new Error("Yerel Android ses motoru kullanılamıyor.");
      this._activeToken++;
      const token = this._activeToken;
      this.isPlaying = true;
      this.isPaused = false;
      this._nativeDone = () => {
        if (token !== this._activeToken) return;
        this._nativeProgress = null;
        this._nativeRange = null;
        if (onDone) onDone();
      };
      this._nativeProgress = (count) => {
        if (token === this._activeToken && onProgress) onProgress(count);
      };
      this._nativeRange = (start, end, count) => {
        if (token === this._activeToken && onRange) onRange(count, start, end);
      };
      const encoder = new TextEncoder();
      const maxBatchBytes = 64 * 1024;
      const maxParagraphBytes = 32 * 1024;
      const splitUtf8 = (value, limit) => {
        const chunks = [];
        let chunk = "";
        let chunkBytes = 0;
        for (const character of value) {
          const characterBytes = encoder.encode(character).length;
          if (chunk && chunkBytes + characterBytes > limit) {
            chunks.push(chunk);
            chunk = "";
            chunkBytes = 0;
          }
          chunk += character;
          chunkBytes += characterBytes;
        }
        if (chunk) chunks.push(chunk);
        return chunks;
      };
      const batches = [];
      let batch = [];
      let bytes = 0;
      for (const paragraph of paragraphs) {
        const value = String(paragraph || "");
        for (const part of splitUtf8(value, maxParagraphBytes)) {
          const size = encoder.encode(part).length + 16;
          if (batch.length && bytes + size > maxBatchBytes) {
            batches.push(batch);
            batch = [];
            bytes = 0;
          }
          batch.push(part);
          bytes += size;
        }
      }
      if (batch.length) batches.push(batch);
      try {
        for (let index = 0; index < batches.length; index++) {
          if (token !== this._activeToken) return;
          await this.native.speakQueue({ paragraphs: batches[index], rate: Number(this.rate) || 1.0, language: "tr-TR", reset: index === 0 });
        }
        if (token === this._activeToken) await this.native.finishQueue();
      } catch (error) {
        if (token === this._activeToken) {
          this.isPlaying = false;
          this._nativeDone = null;
          this._nativeProgress = null;
          if (this.onError) this.onError(error);
        }
        throw error;
      }
    }

    speakParagraph(text, onDone) {
      if (!text || !text.trim()) {
        if (onDone) onDone();
        return;
      }

      let token;
      if (this.native) {
        this._activeToken++;
        token = this._activeToken;
        this.isPlaying = true;
        this.isPaused = false;
        this._nativeDone = () => {
          if (token !== this._activeToken) return;
          if (onDone) onDone();
        };
        this.native.speak({ text: text.trim(), rate: Number(this.rate) || 1.0, language: "tr-TR" })
          .catch((error) => {
            if (token !== this._activeToken) return;
            this.isPlaying = false;
            this._nativeDone = null;
            if (this.onError) this.onError(error);
          });
        return;
      }

      if (!synth) {
        this.isPlaying = false;
        if (this.onError) this.onError(new Error("Bu tarayıcı seslendirmeyi desteklemiyor."));
        return;
      }
      this.stop();
      token = this._activeToken;
      this.isPlaying = true;

      const utter = new SpeechSynthesisUtterance(text.trim());
      const voice = this.findVoice();
      if (voice) utter.voice = voice;
      utter.rate = Number(this.rate) || 1.0;
      utter.pitch = 1.0;

      utter.onstart = () => {
        if (token !== this._activeToken) return;
        if (this.onStart) this.onStart();
      };

      utter.onboundary = (event) => {
        if (token === this._activeToken && this.onBoundary && Number.isFinite(event.charIndex)) this.onBoundary(event.charIndex, event.charLength || 0);
      };

      utter.onend = () => {
        if (token !== this._activeToken) return;
        const delay = Number(this.pauseMs) || 0;
        this._pauseTimer = setTimeout(() => {
          if (token !== this._activeToken) return;
          this.isPlaying = false;
          if (onDone) onDone();
        }, delay);
      };

      utter.onerror = (err) => {
        if (token !== this._activeToken) return;
        this.isPlaying = false;
        if (this.onError) this.onError(err);
      };

      synth.speak(utter);
    }
  }

  window.TTSEngine = TTSEngine;
})();
