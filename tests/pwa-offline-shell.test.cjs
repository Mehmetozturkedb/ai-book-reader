"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const worker = fs.readFileSync("service-worker.js", "utf8");
const registration = fs.readFileSync("js/pwa-register.js", "utf8");

test("supported browsers register the app service worker", () => {
  assert.match(html, /js\/pwa-register\.js/);
  assert.match(registration, /navigator\.serviceWorker\.register\("\.\/service-worker\.js"\)/);
  assert.match(registration, /addEventListener\("load"/);
});

test("every local script referenced by index is included in the offline shell", () => {
  const shell = worker.match(/const SHELL_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(shell, "service worker shell asset list exists");
  const cached = new Set(Array.from(shell[1].matchAll(/["']([^"']+)["']/g), match => match[1].replace(/^\.\//, "")));
  const scripts = Array.from(html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi), match => match[1]);
  const localScripts = scripts.filter(src => !/^(?:[a-z]+:)?\/\//i.test(src)).map(src => src.replace(/^\.\//, ""));
  const missing = localScripts.filter(src => !cached.has(src));
  assert.deepEqual(missing, [], "uncached local scripts: " + missing.join(", "));
});

test("offline shell cache version is bumped to refresh previous installations", () => {
  assert.match(worker, /ai-book-reader-shell-v3/);
  assert.doesNotMatch(worker, /\.\/js\/pwa\.js/);
});
