"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const redesign = fs.readFileSync("js/bookshelf-moon-redesign.js", "utf8");
const css = fs.readFileSync("css/style.css", "utf8");
const library = fs.readFileSync("js/library.js", "utf8");
const shelfData = fs.readFileSync("js/bookshelf-data.js", "utf8");

test("Moon bookshelf controller is loaded by the app", () => {
  assert.match(html, /js\/bookshelf-moon-redesign\.js/);
  assert.match(redesign, /moonCategoryBtn/);
  assert.match(redesign, /moonFilterBtn/);
});
test("top bar, search history, drawer, overflow menu and add FAB exist", () => {
  for (const id of ["moonDrawerBtn", "moonCategoryBtn", "moonSearchBtn", "moonFilterBtn", "moonMoreBtn", "moonFab"]) assert.match(redesign, new RegExp(id));
  assert.match(redesign, /moonSearchHistory/);
  assert.match(redesign, /moonDrawerBackdrop/);
  assert.match(redesign, /moonMoreMenu/);
});
test("filter panel includes requested sort, read state, layout and file type", () => {
  for (const key of ["Kitap Adı", "Yazar", "İçe Aktarma Zamanı", "Depolama Klasörü", "Son liste", "moonUnread", "moonReading", "moonFinished", "data-layout", "moonFileType"]) assert.ok(redesign.includes(key));
});
test("folder categories use saved book paths and filter metadata", () => {
  assert.match(shelfData, /parts\.slice\(1, -1\)\.join\(" › "\)/);
  assert.match(app, /window\.BookShelfData\.categoryFor\(book, savedBookGenres\)/);
  assert.match(app, /window\.BookShelfData\.categoriesFor\(books, savedBookGenres\)/);
  for (const key of ["filePath", "fileName", "author", "rating", "lastRead"]) assert.match(shelfData, new RegExp(key + ": String"));
  assert.match(redesign, /activeFolderPath/);
});
test("all books render in groups of four per scrollable shelf without a page cap", () => {
  assert.match(app, /const renderedBooks = visibleBooks;/);
  assert.match(app, /Math\.ceil\(renderedBooks\.length \/ 4\)/);
  assert.match(app, /Math\.floor\(bookIndex \/ 4\)/);
  assert.doesNotMatch(app, /libraryRenderLimit|Daha fazla göster/);
  assert.match(css, /grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css, /overflow-y:auto !important/);
  assert.match(css, /aspect-ratio:2 \/ 3 !important/);
  assert.match(css, /background-repeat:no-repeat/);
  assert.match(css, /book-card-options/);
  assert.match(redesign, /Math\.ceil\(sorted\.length\/4\)/);
  assert.match(redesign, /Math\.floor\(index\/4\)/);
  assert.doesNotMatch(redesign, /length:5|Math\.min\(4,Math\.floor/);
  assert.match(css, /flex:1 1 0 !important/);
  assert.match(css, /overflow-y:auto !important/);
  assert.match(css, /right:14px !important/);
  assert.match(css, /data-bookshelf-layout="list"[\s\S]*?grid-template-columns:1fr !important/);
  assert.match(css, /left:auto !important/);
  assert.match(css, /aspect-ratio:2 \/ 3 !important/);
});
test("shelf rows cannot be forced to share one viewport height", () => {
  assert.doesNotMatch(css, /\.library-panel\.moon-fullscreen-library \.library-list\.bookshelf-layout > \.bookshelf-shelf\s*\{[^}]*height:\s*20% !important/s);
  assert.match(css, /\.library-panel\.moon-fullscreen-library \.bookshelf-shelf[\s\S]*?flex:0 0 auto !important/);
  assert.match(css, /\.library-panel\.moon-fullscreen-library \.library-list\.bookshelf-layout[\s\S]*?overflow-y:auto !important/);
});
test("book records and cover blobs remain in IndexedDB", () => {
  assert.match(library, /indexedDB\.open\(DB_NAME/);
  assert.match(library, /store\.put\(record\)/);
  assert.match(app, /coverBlob: parsed\.coverBlob/);
});
test("real embedded book covers are kept in the bookshelf", () => {
  assert.match(app, /book-card-cover-image moon-book-cover-image/);
  assert.match(redesign, /moon-book-cover-image/);
});
test("Android WebView fallback rules are present", () => {
  assert.match(css, /@supports not \(height:100dvh\)/);
  assert.match(css, /@supports not \(backdrop-filter:blur\(1px\)\)/);
  assert.match(css, /@supports not \(color:color-mix/);
});
test("existing ratings remain available", () => {
  const shelf = fs.readFileSync("js/bookshelf-ui.js", "utf8");
  assert.match(shelf, /score <= 10/);
  assert.match(shelf, /max = "100"/);
});

test("folder menu groups books by parent directory instead of listing each file", () => {
  assert.match(redesign, /function folderPath\(card\)/);
  assert.match(redesign, /parts\.pop\(\)/);
  assert.match(redesign, /folderCounts\.set\(path, \(folderCounts\.get\(path\) \|\| 0\) \+ 1\)/);
  assert.match(redesign, /activeFolderPath=path/);
});

test("folder navigation displays the selected folder name, not its parent", () => {
  assert.match(redesign, /path\.split\("\/"\)\.pop\(\) \|\| path/);
  assert.doesNotMatch(redesign, /path\.split\("\/"\)\.slice\(-2,-1\)\[0\]/);
});

test("Android folder import reads files in bounded parallel batches and retains progress", () => {
  assert.match(app, /const candidates = result\.files\.slice\(offset, offset \+ 3\)/);
  assert.match(app, /const hasUnknownSize = candidates\.some\(item => !\(Number\(item\.size\) > 0\)\)/);
  assert.match(app, /const batchSize = hasUnknownSize \? 1 : largestKnownSize > 32 \* 1024 \* 1024 \? 1 : largestKnownSize > 12 \* 1024 \* 1024 \? 2 : 3/);
  assert.match(app, /for \(let offset = 0; offset < result\.files\.length;\)/);
  assert.match(app, /offset \+= batchItems\.length/);
  assert.match(app, /Promise\.all\(batchItems\.map\(async \(item\)/);
  assert.match(app, /await window\.NativeFolderImport\.readFile\(\{ uri: item\.uri \}\)/);
  assert.match(app, /if \(readyFiles\.length\) await importBookFolder\(readyFiles, counts, true\)/);
  assert.match(app, /counts\.processed\+\+|counts\.processed\s*\+=\s*1/);
  assert.match(app, /known\.add\(key\)/);
  assert.match(app, /item\.relativePath \|\| item\.name/);
});

test("the supplied wooden plank is applied once per shelf row without overriding user backgrounds or alternate layouts", () => {
  assert.ok(fs.existsSync("assets/shelf-row.webp"), "the row artwork must exist in the assets folder");
  assert.match(css, /bookshelf-layout:not\(\[data-bookshelf-layout="list"\]\):not\(\[data-custom-background="true"\]\)/);
  assert.match(css, /bookshelf-shelf\s*\{[\s\S]*?background-image:url\("\.\.\/assets\/shelf-row\.webp"\) !important/);
  assert.match(css, /background-size:100% 100% !important/);
  assert.match(css, /background-repeat:no-repeat !important/);
  assert.doesNotMatch(css, /\.bookshelf-shelf::after/);
});


test("the app launches into the bookshelf instead of the playback screen", () => {
  assert.match(html, /<section id="libraryPanel" class="library-panel"(?! hidden)/);
  assert.match(html, /<section id="playerView" class="player-view">/);
});
test("opening a book enters the immersive text reader, not the player", () => {
  assert.match(app, /renderBook\(\); showView\("reader"\); refreshBookmarks\(\);/);
  assert.match(app, /document\.body\.classList\.toggle\("immersive-reader"/);
  assert.match(app, /history\.replaceState\(currentNavigationState\(\)/);
  assert.match(css, /body\.immersive-reader #readerView \.reader-header/);
  assert.match(css, /body\.immersive-reader #readerContent\.reader-content/);
});
test("immersive reader initially hides non-text controls and uses a paper-like serif page", () => {
  assert.match(css, /body\.immersive-reader > \.app-shell > \.topbar/);
  assert.match(css, /background-color: #eee2ca !important/);
  assert.match(css, /font-family: Georgia, "Times New Roman", serif !important/);
  assert.match(css, /reader-header,[\s\S]*?display: none !important/);
});

test("pinned books show a visible pin marker and the cover options button stays at the lower-right", () => {
  assert.match(app, /if \(book\.pinned\)\s*\{[\s\S]*?book-card-pinned-marker/);
  assert.match(app, /Başa tutturulmuş kitap/);
  assert.match(css, /\.book-card-pinned-marker[\s\S]*?background:var\(--accent\)/, "The pinned marker must use the selected theme accent.");
  const finalOptions = css.slice(css.lastIndexOf("Each book keeps its own options button"));
  assert.match(finalOptions, /\.book-card-options[\s\S]*?left:auto !important[\s\S]*?right:14px !important[\s\S]*?bottom:2px !important/);
});


test("all bookshelf covers use the final uniform 2:3 card area without cropping", () => {
  const finalSizing = css.slice(css.lastIndexOf("Final cover-size normalization"));
  assert.match(finalSizing, /\.bookshelf-shelf > \.moon-book-card[\s\S]*?aspect-ratio:2 \/ 3 !important/);
  assert.match(finalSizing, /\.moon-book-cover-image,[\s\S]*?object-fit:contain !important/);
  assert.match(finalSizing, /\.moon-book-cover-fallback[\s\S]*?object-fit:contain !important/);
  assert.doesNotMatch(finalSizing, /object-fit:cover !important/);
});

test("bookshelf top buttons hide while scrolling down and reappear while scrolling up", () => {
  assert.match(redesign, /const delta = currentTop - lastShelfScrollTop/);
  assert.match(redesign, /delta > 4[\s\S]*?moon-topbar-hidden/);
  assert.match(redesign, /delta < -4[\s\S]*?showShelfTopbar\(\)/);
  assert.match(redesign, /if \(currentTop <= 2 \|\| delta < -4\)/);
  assert.match(redesign, /visibilityObserver\.observe\(panel, \{ attributes: true, attributeFilter: \["hidden"\] \}\)/);
  assert.equal((redesign.match(/list\.addEventListener\("scroll"/g) || []).length, 1, "A single scroll listener must control topbar visibility.");
  assert.match(css, /moon-topbar-hidden \.moon-topbar[\s\S]*?flex:0 0 0/);
});


test("every visible book card uses the same grid-cell dimensions regardless of source cover ratio", () => {
  const finalSizing = css.slice(css.lastIndexOf("Final cover-size normalization"));
  assert.match(finalSizing, /\.bookshelf-shelf > \.moon-book-card[\s\S]*?width:100% !important[\s\S]*?aspect-ratio:2 \/ 3 !important/);
  assert.match(finalSizing, /\.moon-book-cover-image,[\s\S]*?width:100% !important[\s\S]*?height:100% !important[\s\S]*?object-fit:contain !important/);
  assert.doesNotMatch(finalSizing, /object-fit:cover !important/);
});


test("reopening the bookshelf restores both legacy and direction-aware topbar states", () => {
  assert.match(redesign, /panel\.classList\.remove\("moon-controls-hidden", "moon-topbar-hidden"\)/);
  assert.match(redesign, /function showShelfTopbar\(\)\s*\{\s*panel\.classList\.remove\("moon-topbar-hidden", "moon-controls-hidden"\)/);
});


test("bookshelf topbar uses eased motion and respects reduced-motion preferences", () => {
  const motion = css.slice(css.lastIndexOf("Smoother bookshelf top-button motion"));
  assert.match(motion, /flex-basis 340ms cubic-bezier/);
  assert.match(motion, /opacity 240ms ease-out/);
  assert.match(motion, /transform: translateY\(-12px\)/);
  assert.match(motion, /prefers-reduced-motion: reduce/);
  assert.match(motion, /transition: none !important/);
});



test("pinned book marker uses a minimal clothespin emblem instead of a bookmark ribbon", () => {
  assert.match(app, /book-card-clothespin-icon/);
  assert.match(app, /aria-label", "Başa tutturulmuş kitap"/);
  assert.doesNotMatch(app, /pinnedMarker\.textContent\s*=\s*"🔖"/);
  assert.match(css, /\.book-card-clothespin-icon[\s\S]*?width: 19px[\s\S]*?height: 19px/);
});

test("approved wooden clothespin is centered, horizontal and grips the top edge of each cover", () => {
  const finalPin = css.slice(css.lastIndexOf("Approved wooden clothespin: centered"));
  assert.match(finalPin, /\.book-card-pinned-marker[\s\S]*?top:\s*-10px[\s\S]*?left:\s*50%[\s\S]*?transform:\s*translateX\(-50%\)/);
  assert.match(finalPin, /\.book-card-clothespin-icon[\s\S]*?width:\s*30px[\s\S]*?height:\s*30px[\s\S]*?rotate\(90deg\)/);
  assert.match(app, /pinnedMarker\.className = "book-card-pinned-marker"/);
});

test("book options control is anchored inside the lower-right corner of its own cover", () => {
  const finalOptions = css.slice(css.lastIndexOf("Each book keeps its own options button"));
  assert.match(finalOptions, /position:absolute !important[\s\S]*?right:14px !important[\s\S]*?bottom:2px !important/);
  assert.match(app, /options\.className = "book-card-options"/);
});
