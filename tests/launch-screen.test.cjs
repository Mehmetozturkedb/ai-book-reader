"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const launch = fs.readFileSync("js/bookshelf-launch-screen.js", "utf8");
const css = fs.readFileSync("css/bookshelf-empty-state.css", "utf8");
const quotes = JSON.parse(fs.readFileSync("assets/reading-quotes.json", "utf8"));
const parser = fs.readFileSync("js/parser.js", "utf8");

test("launch splash hides its logo while preserving the empty-bookshelf logo and footer", () => {
  assert.match(launch, /render\(inner,msg,showAdd,state\.quote,false\)/);
  assert.match(launch, /render\(empty,msg,true,state\.quote,true\)/);
  assert.match(launch, /if\(showLogo\)/);
  assert.match(launch, /assets\/icons\/app-icon\.svg/);
  assert.doesNotMatch(launch, /node\("h1","launch-app-name","AI Book Reader"\)/);
  assert.match(launch, /Geliştirici: Mehmet Öztürk/);
  assert.match(launch, /quote\.author\)/);
  assert.doesNotMatch(launch, /quote\.author\s*\+\s*" · "\s*\+\s*quote\.source/);
  assert.match(css, /\.launch-footer \.launch-developer\{font-size:8\.4px!important\}/);
  assert.match(launch, /v"\+APP_VERSION/);
});

test("wooden book artwork is wired to web and native Android launcher icons", () => {
  const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
  const androidInstaller = fs.readFileSync("scripts/install-native-android.mjs", "utf8");
  const adaptive = fs.readFileSync("native/android/ai-book-reader-adaptive-icon.xml", "utf8");
  const icon = Buffer.from(fs.readFileSync("native/android/icon-assets/app-icon.webp.base64", "utf8").trim(), "base64");
  const foreground = Buffer.from(fs.readFileSync("native/android/icon-assets/app-icon-foreground.webp.base64", "utf8").trim(), "base64");
  assert.equal(manifest.icons[0].src, "assets/icons/wooden-book-launcher.svg");
  assert.match(fs.readFileSync(manifest.icons[0].src, "utf8"), /data:image\/webp;base64,/);
  assert.equal(icon.toString("ascii", 0, 4), "RIFF");
  assert.equal(foreground.toString("ascii", 0, 4), "RIFF");
  assert.match(androidInstaller, /mipmap-nodpi/);
  assert.match(androidInstaller, /drawable-nodpi/);
  assert.match(adaptive, /@drawable\/ai_book_reader_icon/);
});

test("launch screen rotates sourced reading quotes and avoids immediate repetition", () => {
  assert.match(launch, /raw\.githubusercontent\.com/);
  assert.match(launch, /aiBookReaderLastLaunchQuote/);
  assert.match(launch, /function chooseQuote/);
  assert.ok(quotes.length >= 3);
  assert.ok(quotes.every(q => q.text && q.author && q.source && q.url));
});

test("calendar note is reduced and import percentage text is black", () => {
  assert.match(css, /\.launch-special-title\{font-size:clamp\(18px,4\.5vw,23px\)!important/);
  assert.match(css, /\.launch-special-message\{font-size:clamp\(16px,3\.9vw,18px\)!important/);
  assert.match(css, /\.first-screen-import-detail\{color:#000!important\}/);
});

test("PDF and EPUB text extraction use bounded concurrent batches", () => {
  assert.match(parser, /const pageBatchSize = 3/);
  assert.match(parser, /await Promise\.all\(pageNumbers\.map\(async \(p\)/);
  assert.match(parser, /const epubBatchSize = 3/);
  assert.match(parser, /await Promise\.all\(batchIds\.map\(async \(id\)/);
});
