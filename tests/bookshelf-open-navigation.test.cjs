"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8");
const clickHandler = source.slice(source.indexOf('item.addEventListener("click", async (event) => {'), source.indexOf("activeShelf.appendChild(item);"));

assert.ok(clickHandler.includes("await openBook(file, record);"), "Book card click must open the selected saved book.");
assert.match(
  clickHandler,
  /const hadLibraryHistory = state\.libraryHistoryOpen;\s*state\.libraryHistoryOpen = false;\s*await openBook\(file, record\);/,
  "Selecting a book must leave library-history mode before opening so the reader can hide the bookshelf."
);
assert.doesNotMatch(
  clickHandler,
  /closeLibraryPanel\(\)/,
  "Do not navigate backward after opening a book; that can restore the library instead of the reader."
);
assert.match(
  clickHandler,
  /state\.libraryHistoryOpen = hadLibraryHistory;/,
  "Restore the library-history flag if parsing did not open the selected book."
);
console.log("Bookshelf book-open navigation regression check passed.");
