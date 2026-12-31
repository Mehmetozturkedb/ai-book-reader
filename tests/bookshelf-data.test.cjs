"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "js", "bookshelf-data.js"), "utf8");
const context = { window: {} };
vm.runInNewContext(source, context);
const shelf = context.window.BookShelfData;

assert.equal(typeof shelf.categoryFor, "function");
assert.equal(shelf.categoryFor({ id: "a", filePath: "books/Poetry/poem.epub" }, {}), "Poetry");
assert.equal(shelf.categoryFor({ id: "b", filePath: "poem.epub" }, { b: "Şiir" }), "Şiir");
assert.equal(shelf.categoryFor({ id: "c", filePath: "books\\Felsefe\\book.pdf" }, {}), "Felsefe");
assert.equal(shelf.categoryFor({ id: "d" }, {}), "Diğer");
assert.deepEqual(Array.from(shelf.categoriesFor([
  { id: "a", filePath: "books/Şiir/a.epub" },
  { id: "b", filePath: "books/Felsefe/b.epub" },
  { id: "c" }
], {})), ["Diğer", "Felsefe", "Şiir"]);
assert.deepEqual(Array.from(shelf.categoriesFor(null, {})), []);
console.log("Bookshelf data module checks passed.");
