"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const css = fs.readFileSync("css/style.css", "utf8");

test("reader exposes an accessible chapter list panel", () => {
  assert.match(html, /id="chapterListBtn"/);
  assert.match(html, /aria-controls="chapterListPanel"/);
  assert.match(html, /id="chapterListPanel"[^>]*hidden/);
  assert.match(html, /id="chapterList"/);
});

test("chapter list renders chapter titles and paragraph counts", () => {
  assert.match(app, /function renderChapterList\(\)/);
  assert.match(app, /chapter\.title/);
  assert.match(app, /chapter\.paragraphs\.length \+ " paragraf"/);
  assert.match(app, /setPosition\(index, 0\)/);
});

test("chapter list tracks current chapter and closes after navigation", () => {
  assert.match(app, /function updateChapterListActive\(\)/);
  assert.match(app, /aria-current/);
  assert.match(app, /openChapterList\(false\)/);
});

test("chapter list has responsive styles and respects hidden state", () => {
  assert.match(css, /\.chapter-list-panel\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(css, /@media \(max-width: 420px\)/);
});
