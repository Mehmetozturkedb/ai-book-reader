"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "js", "bookshelf-background-manager.js"), "utf8");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "assets", "bookshelf-backgrounds", "catalog.json"), "utf8"));
function harness({ pro = false, imageLoads = true, stored = "" } = {}) {
  const storage = new Map(stored ? [["aiBookReaderProBookshelfBackgroundId", stored]] : []);
  const attrs = new Map(), props = new Map();
  const list = { style: { setProperty: (k,v) => props.set(k,v), removeProperty: (k) => props.delete(k) }, setAttribute: (k,v) => attrs.set(k,v), removeAttribute: (k) => attrs.delete(k) };
  class MockImage { set src(value) { this.value = value; queueMicrotask(() => imageLoads ? this.onload() : this.onerror()); } }
  const window = {};
  if (pro) window.AIBookReaderProAccess = () => true;
  vm.runInNewContext(source, { window, document: { currentScript: { src: "https://example.test/js/bookshelf-background-manager.js" } }, localStorage: { getItem: k => storage.get(k) || null, setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) }, fetch: async () => ({ ok: true, json: async () => catalog }), Image: MockImage, URL, Promise, Error });
  return { api: window.AIBookShelfBackgrounds, list, storage, attrs, props };
}
test("Pro doğrulayıcısı yokken galeri kilitli kalır ve mevcut tasarıma dokunulmaz", async () => {
  const h = harness({ stored: "classic-library-warm" });
  assert.equal((await h.api.initialize({}, h.list)).status, "locked");
  assert.equal(h.attrs.has("data-pro-background-active"), false);
  assert.equal(await h.api.select("classic-library-warm", {}, h.list), false);
});
test("Doğrulanmış erişim ve yüklenen yerel görsel seçimi cihazda saklar", async () => {
  const h = harness({ pro: true });
  assert.equal(await h.api.select("classic-library-warm", {}, h.list), true);
  assert.equal(h.storage.get("aiBookReaderProBookshelfBackgroundId"), "classic-library-warm");
  assert.equal(h.attrs.get("data-pro-background-active"), "true");
  assert.ok(h.props.get("--bookshelf-gallery-image").includes("classic-library-warm.webp"));
});
test("Bozuk görselde tercih temizlenir ve mevcut tasarıma geri dönülür", async () => {
  const h = harness({ pro: true, imageLoads: false, stored: "classic-library-warm" });
  assert.equal((await h.api.initialize({}, h.list)).status, "fallback-image-unavailable");
  assert.equal(h.storage.has("aiBookReaderProBookshelfBackgroundId"), false);
  assert.equal(h.attrs.has("data-pro-background-active"), false);
  assert.equal(h.props.has("--bookshelf-gallery-image"), false);
});
test("Entegrasyon yalnızca arka plan görselini değiştirir; raf geometrisi korunur", () => {
  const style = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");
  assert.match(style, /data-pro-background-active[\\s\\S]*?background-image:\\s*var\\(--bookshelf-gallery-image\\)/);
  const renderer = fs.readFileSync(path.join(root, "js", "bookshelf-moon-redesign.js"), "utf8");
  assert.match(renderer, /Math\\.ceil\\(sorted.length\\/4\\)/);
  assert.match(renderer, /AIBookShelfBackgrounds\\.initialize\\(panel, list\\)/);
});
