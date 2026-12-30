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
      this.native = window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform() && window.NativeTts ? window.NativeTts : null;
      if (this.native && typeof this.native.addListener === "function") {
        this.native.addListener("playbackEvent", ({ event }) => {
          if (event === "finished") {
            this.isPlaying = false;
            this.isPaused = false;
            const done = this._nativeDone;
            this._nativeDone = null;
            if (done) done();
          } else if (event === "paused") {
            this.isPaused = true;
          } else if (event === "resumed") {
            this.isPaused = false;
          } else if (event === "stopped") {
            this.isPlaying = false;
            this.isPaused = false;
            this._nativeDone = null;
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
      this._nativeDone = null;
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

    speakParagraph(text, onDone) {
      if (!text || !text.trim()) {
        if (onDone) onDone();
        return;
      }

      if (!synth) {
        this.isPlaying = false;
        if (this.onError) this.onError(new Error("Bu tarayıcı seslendirmeyi desteklemiyor."));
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
