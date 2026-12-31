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

test("same file is found by path or matching metadata only after byte comparison", async () => {
  const bytes = new Blob([new Uint8Array([1, 2, 3, 4])]);
  const record = { id: "book-1", fileName: "Kitap.epub", filePath: "Raf/Kitap.epub", fileSize: 4, fileLastModified: 42, blob: bytes };
  const identity = loadIdentity([record]);
  const file = Object.assign(bytes, { name: "Kitap.epub", lastModified: 42 });
  assert.equal(await identity.findExistingBookRecord(file, "Raf\\Kitap.epub"), record);
  assert.equal(await identity.findExistingBookRecord(file, "YeniRaf/Kitap.epub"), record);
});

test("different contents at the same path are not mistaken for a saved copy", async () => {
  const record = { id: "book-1", fileName: "Kitap.epub", filePath: "Raf/Kitap.epub", fileSize: 4, fileLastModified: 42, blob: new Blob([new Uint8Array([1, 2, 3, 4])]) };
  const identity = loadIdentity([record]);
  const changed = Object.assign(new Blob([new Uint8Array([1, 2, 9, 4])]), { name: "Kitap.epub", lastModified: 43 });
  assert.equal(await identity.findExistingBookRecord(changed, "Raf/Kitap.epub"), null);
});
