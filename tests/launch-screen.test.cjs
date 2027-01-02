"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html","utf8");
const js = fs.readFileSync("js/launch-screen.js","utf8");
const css = fs.readFileSync("css/launch-screen.css","utf8");
const logo = fs.readFileSync("assets/logos/launch-logo.svg","utf8");
const quotes = JSON.parse(fs.readFileSync("assets/reading-quotes.json","utf8"));

test("launch screen is layered over the existing app without replacing its markup", () => {
  assert.match(html,/css\/launch-screen\.css/);
  assert.match(html,/js\/launch-screen\.js/);
  assert.match(html,/launch-pending/);
  assert.match(js,/document\.body\.append\(splash\)/);
  assert.match(css,/body\.launch-pending \.app-shell/);
  assert.match(css,/launch-library-user\.jpg/);
});
test("launch screen uses the approved open-book logo with a blue bookmark", () => {
  assert.match(js,/assets\/logos\/launch-logo\.svg/);
  assert.match(logo,/fill="#347dbb"/);
  assert.match(logo,/Açık kitap ve mavi ayraç/);
  assert.doesNotMatch(logo,/capacitor|mavi kapasitör/i);
});
test("launch screen keeps the book-add action and developer/version footer", () => {
  assert.match(js,/Kitap ekle/);
  assert.match(js,/Geliştirici: Mehmet Öztürk/);
  assert.match(js,/VERSION = "v0\.1\.0"/);
  assert.match(js,/input\.click\(\)/);
});
test("daily splash is shown once per Istanbul calendar day and preview can be forced", () => {
  assert.match(js,/timeZone:"Europe\/Istanbul"/);
  assert.match(js,/aiBookReaderLastLaunchDateV2/);
  assert.match(js,/if \(seen && !PREVIEW\)/);
  assert.match(js,/previewLaunch/);
});
test("quote attribution is displayed from the local quote catalogue", () => {
  assert.match(js,/assets\/reading-quotes\.json/);
  assert.ok(quotes.length >= 3);
  assert.ok(quotes.every(item => typeof item.text === "string" && typeof item.author === "string" && item.author.trim()));
  assert.match(css,/\.launch-quote-author/);
});
test("splash styles are isolated from the existing bookshelf and reader styles", () => {
  assert.doesNotMatch(css,/^\\s*\\.app-shell\\s*\\{/m);
  assert.doesNotMatch(css,/\.library-panel|#libraryList|\.bookshelf-layout/);
  assert.match(css,/\.launch-splash/);
});