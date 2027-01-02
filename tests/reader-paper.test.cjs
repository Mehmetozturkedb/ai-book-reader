"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function boot(saved = {}) {
  const values = new Map(Object.entries(saved));
  const handlers = {};
  const reader = { dataset: {}, style: { backgroundImage: "", removeProperty(name) { if (name === "background-image") this.backgroundImage = ""; } } };
  const select = { value: "default", addEventListener(name, fn) { handlers["select:" + name] = fn; } };
  const clear = { addEventListener(name, fn) { handlers["clear:" + name] = fn; } };
  const status = { textContent: "", style: {} };
  const input = { addEventListener(name, fn) { handlers["input:" + name] = fn; } };
  const nodes = { readerContent: reader, readerPaperStyle: select, clearReaderPaperImage: clear, readerPaperStatus: status, readerPaperImageInput: input };
  const document = { readyState: "complete", getElementById(id) { return nodes[id] || null; } };
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const context = vm.createContext({ document, localStorage });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/reader-paper.js"), "utf8"), context);
  return { values, handlers, reader, select, status };
}

test("saved paper style is restored and applied", () => {
  const app = boot({ aiBookReaderPaperStyle: "cream" });
  assert.equal(app.select.value, "cream");
  assert.equal(app.reader.dataset.paperStyle, "cream");
});

test("changing paper style persists the choice", () => {
  const app = boot();
  app.select.value = "sage";
  app.handlers["select:change"]();
  assert.equal(app.values.get("aiBookReaderPaperStyle"), "sage");
  assert.equal(app.reader.dataset.paperStyle, "sage");
});

test("valid custom paper image is applied without network access", () => {
  const image = "data:image/jpeg;base64,ZmFrZQ==";
  const app = boot({ aiBookReaderPaperImage: image });
  assert.equal(app.reader.dataset.paperImage, "true");
  assert.ok(app.reader.style.backgroundImage.includes("data:image/jpeg;base64"));
});

test("clearing custom paper image removes it from the page", () => {
  const app = boot({ aiBookReaderPaperImage: "data:image/jpeg;base64,ZmFrZQ==" });
  app.handlers["clear:click"]();
  assert.equal(app.values.has("aiBookReaderPaperImage"), false);
  assert.equal(app.reader.dataset.paperImage, undefined);
  assert.equal(app.reader.style.backgroundImage, "");
});


test("immersive reader keeps the full book text in a touch-scrollable viewport", () => {
  const css = fs.readFileSync(path.join(__dirname, "../css/style.css"), "utf8");
  const marker = "Reliable full-page text scrolling in the immersive reader";
  const rules = css.slice(css.lastIndexOf(marker));
  assert.match(rules, /#readerView\.reader-view\.active\s*\{[^}]*display:\s*flex\s*!important/s);
  assert.match(rules, /#readerContent\.reader-content\s*\{[^}]*flex:\s*1 1 auto\s*!important/s);
  assert.match(rules, /min-height:\s*0\s*!important/);
  assert.match(rules, /overflow-y:\s*auto\s*!important/);
  assert.match(rules, /-webkit-overflow-scrolling:\s*touch/);
  assert.match(rules, /touch-action:\s*pan-y/);
});
