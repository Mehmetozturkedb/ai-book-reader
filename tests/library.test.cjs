"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createIndexedDB() {
  const records = new Map();
  const db = {
    objectStoreNames: { contains: name => name === "books" },
    createObjectStore() { return { createIndex() {} }; },
    transaction() {
      const tx = {
        oncomplete: null, onerror: null, onabort: null,
        objectStore() {
          return {
            get(id) {
              const req = {};
              queueMicrotask(() => {
                req.result = records.get(id);
                if (req.onsuccess) req.onsuccess();
                queueMicrotask(() => { if (tx.oncomplete) tx.oncomplete(); });
              });
              return req;
            },
            getAll() {
              const req = {};
              queueMicrotask(() => {
                req.result = Array.from(records.values());
                if (req.onsuccess) req.onsuccess();
                queueMicrotask(() => { if (tx.oncomplete) tx.oncomplete(); });
              });
              return req;
            },
            put(record) {
              const req = {};
              queueMicrotask(() => {
                records.set(record.id, record);
                req.result = record.id;
                if (req.onsuccess) req.onsuccess();
                queueMicrotask(() => { if (tx.oncomplete) tx.oncomplete(); });
              });
              return req;
            },
            delete(id) {
              const req = {};
              queueMicrotask(() => {
                records.delete(id);
                if (req.onsuccess) req.onsuccess();
                queueMicrotask(() => { if (tx.oncomplete) tx.oncomplete(); });
              });
              return req;
            }
          };
        }
      };
      return tx;
    }
  };
  return {
    open() {
      const req = { result: db };
      queueMicrotask(() => {
        if (req.onupgradeneeded) req.onupgradeneeded();
        if (req.onsuccess) req.onsuccess();
      });
      return req;
    }
  };
}

function loadLibrary(indexedDB) {
  const window = { indexedDB };
  const context = vm.createContext({ window, Date, Promise, Error, Math });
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

test("library saves, lists, restores, updates progress and deletes a book", async () => {
  const library = loadLibrary(createIndexedDB());
  const record = {
    id: "book-1", title: "Deneme", fileName: "deneme.txt",
    blob: { type: "text/plain" }, chapterIndex: 0, paragraphIndex: 0,
    updatedAt: 1
  };

  await library.save(record);
  assert.equal((await library.list()).length, 1);
  assert.equal((await library.get("book-1")).title, "Deneme");

  const updated = await library.updateProgress("book-1", 2, 4, true);
  assert.equal(updated, true);
  const restored = await library.get("book-1");
  assert.equal(restored.chapterIndex, 2);
  assert.equal(restored.paragraphIndex, 4);
  assert.equal(restored.completed, true);

  await library.remove("book-1");
  assert.equal((await library.list()).length, 0);
});
