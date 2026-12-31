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

const coverA = shelf.coverPresentation({ title: "Küçük Prens.epub" });
assert.equal(coverA.title, "Küçük Prens");
assert.equal(coverA.initials, "KP");
assert.ok(coverA.hueA >= 0 && coverA.hueA < 360);
assert.equal(coverA.hueB, (coverA.hueA + 53) % 360);
const coverB = shelf.coverPresentation({ fileName: "şiirler.pdf" });
assert.equal(coverB.title, "şiirler");
assert.equal(coverB.initials, "Şİ");

const metadata = shelf.cardMetadata({
  id: "book-1", title: "Deneme", fileName: "deneme.epub", updatedAt: 123,
  pinned: true, filePath: "books/Şiir/deneme.epub", author: "Yazar",
  series: "Dizi", ratingScore: 84, lastReadAt: 456, chapterIndex: 2,
  paragraphIndex: 0, completed: false
}, "Şiir");
assert.equal(metadata.bookId, "book-1");
assert.equal(metadata.pinned, "true");
assert.equal(metadata.genre, "Şiir");
assert.equal(metadata.rating, "84");
assert.equal(metadata.lastRead, "456");
assert.equal(metadata.readState, "reading");
assert.equal(metadata.completed, "");
assert.equal(shelf.cardMetadata({ id: "done", completed: true }, "Diğer").readState, "finished");
assert.equal(shelf.cardMetadata({ id: "new" }, "Diğer").readState, "unread");
