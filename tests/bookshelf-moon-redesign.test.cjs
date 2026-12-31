"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const redesign = fs.readFileSync("js/bookshelf-moon-redesign.js", "utf8");
const css = fs.readFileSync("css/style.css", "utf8");

test("Moon-inspired bookshelf loads its redesign controller", () => {
  assert.match(html, /js\/bookshelf-moon-redesign\.js/);
  assert.match(redesign, /moonGenreBtn/);
  assert.match(redesign, /moonFilterBtn/);
});
test("filter dialog exposes unread, reading and finished states", () => {
  assert.match(redesign, /moonUnread/);
  assert.match(redesign, /moonReading/);
  assert.match(redesign, /moonFinished/);
  assert.match(app, /item\.dataset\.readState = book\.completed \? "finished" : hasProgress \? "reading" : "unread"/);
});
test("book covers are text-free 3D decorative artwork", () => {
  assert.match(redesign, /moon-book-cover/);
  assert.match(css, /\.moon-book-cover::before/);
  assert.match(css, /\.moon-book-cover::after/);
  assert.match(css, /\.moon-cover-art/);
});
test("existing ten-star and hundred-point ratings remain available", () => {
  const shelf = fs.readFileSync("js/bookshelf-ui.js", "utf8");
  assert.match(shelf, /score <= 10/);
  assert.match(shelf, /max = "100"/);
});
