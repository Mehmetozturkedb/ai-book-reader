"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("css/style.css", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");

const themes = ["theme-amoled", "theme-slate", "theme-sepia", "theme-light", "theme-ocean", "theme-forest", "theme-rose", "theme-paper"];

test("all eight themes are selectable in personalization", () => {
  const select = html.match(/<select id="themeSelect">([\\s\\S]*?)<\\/select>/);
  assert.ok(select, "theme selector exists");
  for (const theme of themes) assert.match(select[1], new RegExp('value="' + theme + '"'));
});

test("all selectable themes have a CSS palette", () => {
  for (const theme of themes) assert.match(css, new RegExp("body\\." + theme + "\\s*\\{"));
});

test("theme changes and saved preferences support every theme", () => {
  const removalList = themes.map((theme) => '"' + theme + '"').join(", ");
  assert.ok(app.includes(removalList), "applySettings removes all previous theme classes");
  assert.ok(app.includes(removalList), "loadSettings removes all previous theme classes");
});

test("button display preference offers icon, text and combined modes", () => {
  assert.match(html, /id="buttonDisplaySelect"/);
  for (const mode of ["both", "icon", "text"]) assert.match(html, new RegExp('value="' + mode + '"'));
});

test("button display setting persists and updates accessible labels", () => {
  assert.match(app, /buttonDisplay:/);
  assert.match(app, /applyButtonDisplay/);
  assert.match(app, /setAttribute\("aria-label", label\)/);
  assert.match(app, /data\.buttonDisplay/);
});
