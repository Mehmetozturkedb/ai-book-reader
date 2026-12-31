"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const parser = fs.readFileSync("js/parser.js", "utf8");
const shelf = fs.readFileSync("js/bookshelf-ui.js", "utf8");
const css = fs.readFileSync("css/style.css", "utf8");

test("library exposes five-by-four adjustable bookshelf and genre filters", () => {
  assert.match(html, /id="bookshelfGenreFilter"/);
  assert.match(html, /id="bookshelfCount"[^>]*value="5"/);
  assert.match(html, /id="booksPerShelf"[^>]*value="4"/);
  assert.match(html, /id="bookshelfTemplateSelect"/);
  assert.match(html, /src="js\/bookshelf-ui\.js"/);
});

test("bookshelf stores local genres, ratings, order and shelf appearance", () => {
  assert.match(shelf, /aiBookReaderGenres/);
  assert.match(shelf, /aiBookReaderBookGenres/);
  assert.match(shelf, /aiBookReaderRatings/);
  assert.match(shelf, /aiBookReaderBookOrder/);
  assert.match(shelf, /aiBookReaderShelfBackground/);
  assert.match(shelf, /Okuduklarım/);
});

test("library cards retain stable book IDs and local cover blobs", () => {
  assert.match(app, /item\.dataset\.bookId = book\.id/);
  assert.match(app, /book\.coverBlob instanceof Blob/);
  assert.match(app, /coverBlob: parsed\.coverBlob \|\| null/);
});

test("PDF and EPUB covers are extracted locally", () => {
  assert.match(parser, /createPDFCover/);
  assert.match(parser, /cover-image/);
  assert.match(parser, /coverBlob/);
});

test("bookshelf has mobile layout and shelf finish styles", () => {
  assert.match(css, /bookshelf-shelf/);
  assert.match(css, /data-shelf-template="walnut"/);
  assert.match(css, /@media\(max-width:560px\)/);
});
\ntest("Okuduklarım filter uses completed book state", () => {\n  assert.match(shelf, /selected === "read" ? card\\.dataset\\.completed === "true"/);\n});\n