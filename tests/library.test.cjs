"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadLibrary(indexedDB) {
  const window = { indexedDB };
  const context = vm.createContext({ window, Date, Promise, Error });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/library.js"), "utf8"), context);
  return window.BookLibrary;
}

test("library API exposes local CRUD and progress operations", () => {
  const library = loadLibrary(undefined);
  assert.equal(typeof library.save, "function");
  assert.equal(typeof library.list, "function");
  assert.equal(typeof library.get, "function");
  assert.equal(typeof library.updateProgress, "function");
  assert.equal(typeof library.remove, "function");
});

test("library reports unsupported IndexedDB instead of pretending to save", async () => {
  const library = loadLibrary(undefined);
  await assert.rejects(library.list(), /cihaz içi kitaplığı desteklemiyor/i);
});

test("library rejects incomplete records before attempting storage", async () => {
  const library = loadLibrary(undefined);
  await assert.rejects(library.save({ id: "missing-blob" }), /dosya verisi eksik/i);
});
