"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "bookshelf-empty-state.css"), "utf8");
const style = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");
const launch = fs.readFileSync(path.join(root, "js", "bookshelf-launch-screen.js"), "utf8");
const nativeInstaller = fs.readFileSync(path.join(root, "scripts", "install-native-android.mjs"), "utf8");

assert.match(app, /empty\.className = "bookshelf-empty-state"/, "An empty library must render its dedicated launch surface.");
assert.match(app, /addButton\.type = "button"/, "The centered action must be a real button.");
assert.match(app, /window\.NativeFolderImport && window\.NativeFolderImport\.pickFolder && folderButton/, "Android must use the native complete-folder picker.");
assert.match(app, /folderInput\.click\(\)/, "Browsers must use the directory picker fallback.");
assert.match(app, /addButton\.textContent = "Dosya ekle"/, "The empty bookshelf action must be labelled Dosya ekle.");
assert.match(index, /css\/bookshelf-empty-state\.css/, "The empty bookshelf styles must be loaded.");
assert.match(css, /\.launch-splash\{[^}]*assets\/bookshelf-backgrounds\/classic-library-warm\.jpg/s, "The selected warm library image must be used by the launch splash.");
assert.doesNotMatch(css, /#libraryList\.bookshelf-layout\s*\{[^}]*classic-library-warm\.jpg/s, "The launch image must not replace the normal bookshelf background.");
assert.doesNotMatch(css, /background-image:none !important/, "The post-splash empty screen must reveal the existing bookshelf background.");
assert.match(css, /body\.bookshelf-empty-launch-active \.library-panel\.moon-fullscreen-library #libraryList\.bookshelf-layout[\s\S]*?background:\s*transparent/, "The empty bookshelf must leave its existing panel artwork visible.");
assert.doesNotMatch(css, /launch-library-user\.jpg/, "The removed user-provided image must not be referenced.");
assert.match(css, /body\.bookshelf-empty-launch-active #libraryList\.bookshelf-layout/, "The actual library list must receive the full-screen background.");
assert.match(css, /background-size:cover/, "The wooden texture must cover the full launch screen.");
assert.match(css, /rgba\(255,239,215,.28\)/, "The wooden texture must use the brighter approved tone.");
assert.match(css, /\.bookshelf-empty-add\s*\{[\s\S]*?border:0;/, "The add-file button must not have a border.");
assert.match(css, /\.bookshelf-empty-add\s*\{[\s\S]*?box-shadow:none;/, "The add-file button must not have a shadow.");
assert.match(css, /align-items:center[\s\S]*justify-content:center/, "The file action must be centered.");
console.log("Wooden empty bookshelf launch screen checks passed.");

assert.match(app, /function updateFirstScreenImportProgress\(counts\)/, "The first launch screen must show import progress.");
assert.match(app, /counts\.imported \+ " \/ " \+ total \+ " Kitap yüklendi"/, "The progress label must show imported books out of the total.");
assert.match(app, /updateFirstScreenImportProgress\(counts\)/, "The first-screen progress must update while importing.");
assert.match(css, /\.first-screen-import-fill[\s\S]*?background:#1677e8/, "The completed progress portion must be blue.");
assert.match(css, /\.first-screen-import-track[\s\S]*?background:#addcff/, "The remaining progress portion must be light blue.");

assert.match(app, /book-card-clothespin-icon/, "Pinned books must use the approved clothespin marker.");
assert.match(app, /panel\.append\(label, track, detail\)/, "The book count label must appear above the progress track.");
assert.match(css, /\.first-screen-import-label/, "The progress count must have its own overlay label.");
assert.match(css, /justify-content:center/, "The progress count must be centered inside the bar.");
assert.match(app, /percent \+ "% yüklendi"/, "The percentage must appear below the progress bar.");

assert.match(style, /body\.theme-amoled[\s\S]*?--accent:/, "The AMOLED theme must define its own accent color.");
assert.match(style, /library-panel\.moon-fullscreen-library \.book-card-pinned-marker[\s\S]*?background: transparent/, "The wooden clothespin must not use the old accent-color badge.");
assert.match(css, /first-screen-import-track[\s\S]*?background:var\(--surface-2\)/, "Progress track must follow the selected theme surface.");
assert.match(css, /first-screen-import-fill[\s\S]*?background:var\(--accent\)/, "Progress fill must follow the selected theme accent.");
assert.match(css, /first-screen-import-detail[\s\S]*?color:var\(--muted\)/, "Progress percentage must follow the selected theme text palette.");
assert.match(index, /id="accentInput" type="color"/, "Theme accent remains customizable with the existing color picker.");

assert.match(app, /clothespinWood/, "The pin illustration must have a wooden finish.");
assert.match(style, /book-card-clothespin-icon[\s\S]*?transform: rotate\(90deg\)/, "The wooden clothespin must be horizontal.");
assert.match(style, /book-card-pinned-marker[\s\S]*?left: 50%/, "The clothespin must be centered on the book cover edge.");

assert.match(launch, /launch-logo/, "The launch screen must display the replaceable app logo.");
assert.match(launch, /assets\/logos\/launch-logo\.svg/, "The launch logo must be loaded from its dedicated asset path.");
assert.match(launch, /launch-app-name/, "The app name must appear below the logo.");
assert.match(launch, /launch-quote/, "The launch screen must show a reading quote.");
assert.match(launch, /launch-footer/, "The launch screen must show its footer.");
assert.match(launch, /assets\/config\/launch-config\.json/, "The developer credit must be loaded from the external configuration file.");
assert.match(launch, /Geliştirici: /, "The developer credit must be configurable.");
assert.match(launch, /v0\.1\.0/, "The app version must be visible in the footer.");
assert.match(launch, /Günün anlam ve önemi/, "The launch screen must retain the daily significance message.");
assert.match(app, /addButton\.insertAdjacentElement\("afterend", panel\)/, "The import progress panel must sit directly below Dosya ekle.");
assert.match(launch, /addButton\.insertAdjacentElement\("afterend",progress\)/, "The splash must preserve the progress panel below the add-file button.");
assert.match(css, /\.launch-special-title/, "The daily significance message must retain its title styling.");
assert.match(css, /\.first-screen-import-label\{font-size:19\.5px!important/, "The import count must be enlarged.");
assert.match(css, /\.first-screen-import-detail\{font-size:18px!important/, "The import percentage must be enlarged.");

assert.match(nativeInstaller, /setStatusBarColor\(Color\.TRANSPARENT\)/, "Android status bar must remain transparent.");
assert.match(nativeInstaller, /SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN/, "The launch screen must draw behind the status bar.");
assert.match(nativeInstaller, /SYSTEM_UI_FLAG_LIGHT_STATUS_BAR/, "Status bar icons must remain visible over the light wooden background.");
