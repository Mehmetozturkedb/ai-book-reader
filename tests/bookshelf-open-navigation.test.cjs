"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8");
const clickHandler = source.slice(source.indexOf('item.addEventListener("click", async (event) => {'), source.indexOf("activeShelf.appendChild(item);"));

assert.ok(clickHandler.includes("await openBook(file, record);"), "Book card click must open the selected saved book.");
assert.match(
  clickHandler,
  /if \(el\.library && !el\.library\.hidden\) closeLibraryPanel\(\);/,
  "Do not close the library a second time after openBook has already hidden it; that switches to the legacy player view."
);
console.log("Bookshelf book-open navigation regression check passed.");
