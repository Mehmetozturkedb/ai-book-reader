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
      if (synth) {
        synth.cancel();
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

      this.stop();
      const token = this._activeToken;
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
