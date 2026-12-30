"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { findMatches } = require("../js/book-search.js");

test("finds every occurrence across chapters and paragraphs", () => {
  const chapters = [
    { paragraphs: ["Kitap kitaplık.", "Başka bir kitap."] },
    { paragraphs: ["Kitap burada."] }
  ];
  assert.deepEqual(findMatches(chapters, "kitap"), [
    { ci: 0, pi: 0, offset: 0 },
    { ci: 0, pi: 0, offset: 5 },
    { ci: 0, pi: 1, offset: 11 },
    { ci: 1, pi: 0, offset: 0 }
  ]);
});

test("matches Turkish dotted and dotless I case-insensitively", () => {
  const chapters = [{ paragraphs: ["İstanbul ışıkları, ISTANBUL."] }];
  assert.deepEqual(findMatches(chapters, "istanbul"), [
    { ci: 0, pi: 0, offset: 0 },
    { ci: 0, pi: 0, offset: 18 }
  ]);
});

test("empty query or empty chapters returns no matches", () => {
  assert.deepEqual(findMatches([{ paragraphs: ["metin"] }], "   "), []);
  assert.deepEqual(findMatches([], "metin"), []);
});

test("search is literal and does not interpret regular-expression characters", () => {
  assert.deepEqual(findMatches([{ paragraphs: ["a+b aab"] }], "a+b"), [
    { ci: 0, pi: 0, offset: 0 }
  ]);
});
