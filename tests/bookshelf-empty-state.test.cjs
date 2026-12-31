"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "bookshelf-empty-state.css"), "utf8");

assert.match(app, /empty\.className = "bookshelf-empty-state"/, "An empty library must render its dedicated launch surface.");
assert.match(app, /addButton\.htmlFor = "fileInput"/, "The centered action must open the existing file picker.");
assert.match(app, /addButton\.textContent = "Dosya ekle"/, "The empty bookshelf action must be labelled Dosya ekle.");
assert.match(index, /css\/bookshelf-empty-state\.css/, "The empty bookshelf styles must be loaded.");
assert.match(css, /assets\/shelf-row\.webp/, "The empty launch surface must reuse the existing wooden shelf texture.");
assert.match(css, /align-items:center[\s\S]*justify-content:center/, "The file action must be centered.");
console.log("Wooden empty bookshelf launch screen checks passed.");
