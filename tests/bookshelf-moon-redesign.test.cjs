"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const redesign = fs.readFileSync("js/bookshelf-moon-redesign.js", "utf8");
const css = fs.readFileSync("css/style.css", "utf8");

test("Moon-inspired bookshelf loads its redesign controller", () => {
  assert.match(html, /js\/bookshelf-moon-redesign\.js/);
  assert.match(redesign, /moonCategoryBtn/);
  assert.match(redesign, /moonFilterBtn/);
});
test("filter dialog exposes unread, reading and finished states", () => {
  assert.match(redesign, /moonUnread/);
  assert.match(redesign, /moonReading/);
  assert.match(redesign, /moonFinished/);
  assert.match(app, /item\.dataset\.readState = book\.completed \? "finished" : hasProgress \? "reading" : "unread"/);
});
test("bookshelf preserves the real PDF/EPUB cover images", () => {
  assert.match(redesign, /Keep the real cover extracted/);
  assert.match(redesign, /\.book-card-cover-image/);
  assert.match(css, /\.moon-book-cover-image/);
  assert.match(css, /moon-fullscreen-library/);
});
test("existing ten-star and hundred-point ratings remain available", () => {
  const shelf = fs.readFileSync("js/bookshelf-ui.js", "utf8");
  assert.match(shelf, /score <= 10/);
  assert.match(shelf, /max = "100"/);
});


test("selected root folder hierarchy becomes automatic bookshelf categories", () => {
  assert.match(app, /String\(book\.filePath \|\| ""\)/);
  assert.match(app, /parts\.slice\(1, -1\)\.join\(" › "\)/);
  assert.match(app, /const visibleBooks = books\.filter/);
  assert.match(app, /item\.dataset\.genre = categoryFor\(book\)/);
  assert.match(app, /length: 5/);
});
test("Moon bookshelf shows the requested all-books dropdown label", () => {
  assert.match(redesign, /id="moonGenreBtn">Tüm kitaplar <span[^>]*>🔽<\/span>/);
  assert.match(redesign, /moonCategoryLabel/);
});
test("bookshelf photo fills only the shelf area vertically", () => {
  assert.match(css, /\.library-list\.bookshelf-layout[\s\S]*?background-size:100% 100% !important/);
  assert.match(css, /\.bookshelf-shelf[\s\S]*?height:20%/);
});

test("Moon bookshelf exposes top bar, search, drawer, category, filter and overflow menus", () => {
  for (const id of ["moonDrawerBtn", "moonCategoryBtn", "moonSearchBtn", "moonFilterBtn", "moonMoreBtn", "moonFab"]) {
    assert.match(redesign, new RegExp(id));
  }
  assert.match(redesign, /moonSearchHistory/);
  assert.match(redesign, /moonDrawerBackdrop/);
  assert.match(redesign, /moonMoreMenu/);
});
test("filter panel includes the requested sort, reading, layout and file-type controls", () => {
  for (const key of ["author", "folder", "recent", "moonUnread", "moonReading", "moonFinished", "data-layout", "moonFileType"]) {
    assert.match(redesign, new RegExp(key));
  }
});
test("book records expose persistent metadata for folder and file filters", () => {
  for (const key of ["filePath", "fileName", "author", "rating", "lastRead"]) assert.match(app, new RegExp("dataset\\." + key));
  assert.match(fs.readFileSync("js/library.js", "utf8"), /indexedDB\.open\(DB_NAME/);
  assert.match(fs.readFileSync("js/library.js", "utf8"), /coverBlob/);
});
test("five independent shelf rows are retained", () => {
  assert.match(app, /length: 5/);
  assert.match(app, /bookshelf-shelf shelf-row/);
  assert.match(css, /background-repeat:no-repeat/);
});
