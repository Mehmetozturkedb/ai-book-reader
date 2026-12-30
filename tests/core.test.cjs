"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function loadParser() {
  const window = {};
  const context = vm.createContext({ window, document: {}, console });
  vm.runInContext(fs.readFileSync(path.join(root, "js/parser.js"), "utf8"), context);
  return window.BookParser;
}

function loadTTS(withSpeech = true) {
  const timers = [];
  class FakeUtterance {
    constructor(text) {
      this.text = text;
      this.rate = 1;
      this.pitch = 1;
      this.voice = null;
    }
  }
  const voices = [
    { voiceURI: "en-US-test", name: "English", lang: "en-US" },
    { voiceURI: "tr-TR-test", name: "Turkish", lang: "tr-TR" }
  ];
  const synth = withSpeech ? {
    speaking: false,
    paused: false,
    lastUtterance: null,
    cancel() { this.speaking = false; this.paused = false; },
    getVoices() { return voices; },
    speak(utterance) {
      this.lastUtterance = utterance;
      this.speaking = true;
      if (utterance.onstart) utterance.onstart();
    }
  } : null;
  const window = { speechSynthesis: synth };
  const context = vm.createContext({
    window,
    SpeechSynthesisUtterance: FakeUtterance,
    setTimeout(callback, delay) {
      timers.push({ callback, delay });
      return timers.length;
    },
    clearTimeout() {},
    console
  });
  vm.runInContext(fs.readFileSync(path.join(root, "js/tts.js"), "utf8"), context);
  return { Engine: window.TTSEngine, synth, timers };
}

test("TXT parser preserves title and splits paragraphs", async () => {
  const parser = loadParser();
  const result = await parser.parseFile({
    name: "deneme.txt",
    async text() { return "  İlk paragraf.  \n\nİkinci paragraf.\nÜçüncü satır."; }
  });
  assert.equal(result.title, "deneme");
  assert.equal(result.chapters.length, 1);
  assert.equal(result.chapters[0].title, "Tam Metin");
  assert.equal(result.chapters[0].paragraphs.length, 2);
  assert.equal(result.chapters[0].paragraphs[0], "İlk paragraf.");
});

test("TXT parser handles an empty file with a readable placeholder", async () => {
  const parser = loadParser();
  const result = await parser.parseFile({
    name: "bos.txt",
    async text() { return " \n \t "; }
  });
  assert.deepEqual(Array.from(result.chapters[0].paragraphs), ["(Dosya boş görünüyor)"]);
});

test("parser rejects unsupported file extensions", async () => {
  const parser = loadParser();
  await assert.rejects(
    parser.parseFile({ name: "notlar.docx" }),
    /Desteklenmeyen dosya formatı/
  );
});

test("TTS selects Turkish voice and completes after configured paragraph pause", () => {
  const { Engine, synth, timers } = loadTTS();
  const engine = new Engine();
  engine.rate = 1.2;
  engine.pauseMs = 75;
  let started = false;
  let completed = false;
  engine.onStart = () => { started = true; };
  engine.speakParagraph("Merhaba dünya", () => { completed = true; });

  assert.equal(started, true);
  assert.equal(synth.lastUtterance.text, "Merhaba dünya");
  assert.equal(synth.lastUtterance.rate, 1.2);
  assert.equal(synth.lastUtterance.voice.voiceURI, "tr-TR-test");
  synth.lastUtterance.onend();
  assert.equal(timers[0].delay, 75);
  timers[0].callback();
  assert.equal(completed, true);
  assert.equal(engine.isPlaying, false);
});

test("TTS stop invalidates a pending completion callback", () => {
  const { Engine, synth, timers } = loadTTS();
  const engine = new Engine();
  let completed = false;
  engine.speakParagraph("Durdurulacak metin", () => { completed = true; });
  synth.lastUtterance.onend();
  engine.stop();
  timers[0].callback();
  assert.equal(completed, false);
  assert.equal(engine.isPlaying, false);
});

test("TTS reports unsupported browser speech synthesis", () => {
  const { Engine } = loadTTS(false);
  const engine = new Engine();
  let reported = false;
  engine.onError = (error) => {
    reported = /desteklemiyor/i.test(error.message);
  };
  engine.speakParagraph("Test", () => {});
  assert.equal(reported, true);
});
