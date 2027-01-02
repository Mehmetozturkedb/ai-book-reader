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
  assert.match(app, /window\.BookShelfData\.cardMetadata\(book, categoryFor\(book\)\)/);
  assert.match(app, /book\.coverBlob instanceof Blob/);
  assert.match(app, /coverBlob: parsed\.coverBlob \|\| null/);
});

test("single-file and folder imports skip matching saved paths and file fingerprints", () => {
  assert.ok(app.includes("async function findExistingBookRecord(file, relativePath)"));
  assert.ok(app.includes("normalizeBookFilePath(record.filePath || record.fileName)"));
  assert.ok(app.includes("fileSize: Number(file.size) || 0"));
  assert.ok(app.includes("fileLastModified: Number(file.lastModified) || 0"));
  assert.ok(app.includes("reserveBookFingerprint(counts, fingerprint, file)"));
  assert.ok(app.includes("knownPathFingerprints.get(key)"));
  assert.ok(app.includes("reservedPaths.has(key)"));
  assert.ok(app.includes("mevcut kayıt açılıyor"));
  assert.ok(app.includes('duplicateError.code = "DUPLICATE_BOOK"'));
  assert.ok(app.includes("counts.skipped++"));
  assert.ok(app.includes("yinelenen atlandı"));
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

test("Okuduklarım filter uses completed book state", () => {
  assert.match(shelf, /selected === "read" \? card\.dataset\.completed === "true"/);
});

test("duplicate metadata is verified against file bytes in bounded chunks", async () => {
  assert.match(app, /async function sameBookFileContents\(left, right\)/);
  assert.match(app, /const chunkSize = 64 \* 1024/);
  assert.match(app, /await sameBookFileContents\(file, existing\)/);
  assert.match(app, /await sameBookFileContents\(file, record\.blob\)/);
  assert.doesNotMatch(app, /knownFingerprints\.has\(fingerprint\)/);
  const start = app.indexOf("async function sameBookFileContents(");
  const end = app.indexOf("  async function findExistingBookRecord", start);
  assert.ok(start >= 0 && end > start);
  const helper = app.slice(start, end) + String.fromCharCode(10) + "this.sameBookFileContents = sameBookFileContents;";
  const context = require("node:vm").createContext({});
  require("node:vm").runInContext(helper, context);
  const sameBytesA = new Blob([new Uint8Array([1, 2, 3, 4])]);
  const sameBytesB = new Blob([new Uint8Array([1, 2, 3, 4])]);
  const differentBytes = new Blob([new Uint8Array([1, 2, 9, 4])]);
  assert.equal(await context.sameBookFileContents(sameBytesA, sameBytesB), true);
  assert.equal(await context.sameBookFileContents(sameBytesA, differentBytes), false);
  assert.equal(await context.sameBookFileContents(sameBytesA, new Blob([new Uint8Array([1, 2, 3])])), false);
});
