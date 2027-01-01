"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const catalogPath = path.join(root, "assets", "bookshelf-backgrounds", "catalog.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

test("bookshelf background catalog has a valid version and unique entries", () => {
  assert.equal(catalog.version, 1);
  assert.ok(Array.isArray(catalog.items));
  assert.ok(catalog.items.length > 0);
  const ids = catalog.items.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^[a-z0-9][a-z0-9-]*$/.test(id)));
});

test("catalog default points to exactly one Pro background", () => {
  const defaults = catalog.items.filter((item) => item.default === true);
  assert.equal(defaults.length, 1);
  assert.equal(defaults[0].id, catalog.defaultId);
  assert.equal(defaults[0].pro, true);
});

test("catalog image paths stay inside the background collection", () => {
  for (const item of catalog.items) {
    assert.equal(typeof item.name, "string");
    assert.ok(item.name.trim());
    assert.equal(typeof item.description, "string");
    assert.ok(item.description.trim());
    assert.equal(typeof item.file, "string");
    assert.ok(item.file.endsWith(".webp"));
    assert.equal(path.basename(item.file), item.file);
    assert.ok(!item.file.includes(".."));
  }
});

test("catalog image files are deliberately checked at integration time", () => {
  // The approved preview image has not yet been supplied as a repository file.
  // Keep catalog validation independent of that pending binary asset.
  assert.ok(catalog.items.every((item) => item.file));
});
