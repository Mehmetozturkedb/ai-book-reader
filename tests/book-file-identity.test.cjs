"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("js/app.js", "utf8");
const start = app.indexOf("  function normalizeBookFilePath(value) {");
const end = app.indexOf("  async function openBook(file, savedRecord)", start);
assert.ok(start >= 0 && end > start, "file identity helpers must remain in app.js");
const helperSource = app.slice(start, end) + "\nthis.identity = { normalizeBookFilePath, getBookFileFingerprint, getBookRecordFingerprint, findExistingBookRecord };";

function loadIdentity(records) {
  const window = { BookLibrary: { list: async () => records } };
  const context = vm.createContext({ window });
  vm.runInContext(helperSource, context);
  return context.identity;
}

test("file paths are normalized consistently for Turkish names and Windows separators", () => {
  const identity = loadIdentity([]);
  assert.equal(identity.normalizeBookFilePath("Kitaplar\\İçerik.PDF"), "kitaplar/içerik.pdf");
});

test("file fingerprints use name, size and last-modified time", () => {
  const identity = loadIdentity([]);
  assert.equal(identity.getBookFileFingerprint({ name: "Kitap.epub", size: 1200, lastModified: 42 }), "kitap.epub|1200|42");
});

test("legacy records derive file identity from their stored File blob", () => {
  const identity = loadIdentity([]);
  assert.equal(identity.getBookRecordFingerprint({ fileName: "Kitap.pdf", blob: { size: 900, lastModified: 17 } }), "kitap.pdf|900|17");
});

test("same file is found by path or by identical fingerprint", async () => {
  const record = { id: "book-1", fileName: "Kitap.epub", filePath: "Raf/Kitap.epub", fileSize: 1200, fileLastModified: 42 };
  const identity = loadIdentity([record]);
  assert.equal(await identity.findExistingBookRecord({ name: "Kitap.epub", size: 1200, lastModified: 42 }, "Raf\\Kitap.epub"), record);
  assert.equal(await identity.findExistingBookRecord({ name: "Kitap.epub", size: 1200, lastModified: 42 }, "YeniRaf/Kitap.epub"), record);
});

test("a changed file at the same path is not mistaken for the saved copy", async () => {
  const record = { id: "book-1", fileName: "Kitap.epub", filePath: "Raf/Kitap.epub", fileSize: 1200, fileLastModified: 42 };
  const identity = loadIdentity([record]);
  assert.equal(await identity.findExistingBookRecord({ name: "Kitap.epub", size: 1400, lastModified: 43 }, "Raf/Kitap.epub"), undefined);
});
