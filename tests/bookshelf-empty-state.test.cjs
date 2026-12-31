"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "bookshelf-empty-state.css"), "utf8");

assert.match(app, /empty\.className = "bookshelf-empty-state"/, "An empty library must render its dedicated launch surface.");
assert.match(app, /addButton\.type = "button"/, "The centered action must be a real button.");
assert.match(app, /window\.NativeFolderImport && window\.NativeFolderImport\.pickFolder && folderButton/, "Android must use the native complete-folder picker.");
assert.match(app, /folderInput\.click\(\)/, "Browsers must use the directory picker fallback.");
assert.match(app, /addButton\.textContent = "Dosya ekle"/, "The empty bookshelf action must be labelled Dosya ekle.");
assert.match(index, /css\/bookshelf-empty-state\.css/, "The empty bookshelf styles must be loaded.");
assert.match(css, /assets\/shelf-row\.webp/, "The empty launch surface must reuse the existing wooden texture.");
assert.match(css, /body\.bookshelf-empty-launch-active #libraryList\.bookshelf-layout/, "The actual library list must receive the full-screen background.");
assert.match(css, /background-size:cover/, "The wooden texture must cover the full launch screen.");
assert.match(css, /rgba\(255,239,215,.28\)/, "The wooden texture must use the brighter approved tone.");
assert.match(css, /\.bookshelf-empty-add\s*\{[\s\S]*?border:0;/, "The add-file button must not have a border.");
assert.match(css, /\.bookshelf-empty-add\s*\{[\s\S]*?box-shadow:none;/, "The add-file button must not have a shadow.");
assert.match(css, /align-items:center[\s\S]*justify-content:center/, "The file action must be centered.");
console.log("Wooden empty bookshelf launch screen checks passed.");
