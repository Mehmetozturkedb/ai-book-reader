"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("js/bookshelf-rating-filter.js", "utf8");
const css = fs.readFileSync("css/bookshelf-rating-filter.css", "utf8");

test("the rating filter is loaded as an additive bookshelf module", () => {
  assert.match(html, /css\/bookshelf-rating-filter\.css/);
  assert.match(html, /js\/bookshelf-moon-redesign\.js[\s\S]*?js\/bookshelf-rating-filter\.js/);
  assert.match(script, /aiBookReaderRatings/);
});

test("the rating menu shows ten star levels and live book counts", () => {
  assert.match(script, /for \(let score = 10; score >= 1; score -= 1\)/);
  assert.match(script, /counts\.get\(score\)/);
  assert.match(script, /Derecelendirmeler/);
  assert.match(script, /kitap/);
});

test("a selected star level filters cards without replacing the existing bookshelf renderer", () => {
  assert.match(script, /dataset\\.ratingFilterActive/);
  assert.match(script, /dataset\\.ratingFilterMatch/);
  assert.match(script, /applyFilter\(score\)/);
  assert.match(css, /data-rating-filter-match="false"/);
  assert.match(css, /data-rating-empty="true"/);
});

test("existing ratings are read from the current local rating store", () => {
  assert.match(script, /localStorage\.getItem\("aiBookReaderRatings"/);
  assert.match(script, /saved\.stars/);
  assert.match(script, /MutationObserver/);
});
