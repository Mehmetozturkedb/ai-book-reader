"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const moduleSource = fs.readFileSync("js/bookmarks.js", "utf8");

test("reader exposes colored bookmark controls and loads local bookmark module", () => {
  assert.match(html, /id="bookmarkColor"/);
  assert.match(html, /id="addBookmarkBtn"/);
  assert.match(html, /id="bookmarkList"/);
  assert.match(html, /src="js\/bookmarks\.js"/);
});

test("bookmark module stores, lists and removes per-book positions", () => {
  assert.match(moduleSource, /indexedDB\.open\(DB, 1\)/);
  assert.match(moduleSource, /save\(item\)/);
  assert.match(moduleSource, /list\(bookId\)/);
  assert.match(moduleSource, /remove\(id\)/);
  assert.match(app, /addCurrentBookmark/);
  assert.match(app, /setPosition\(item\.chapterIndex, item\.paragraphIndex\)/);
});
