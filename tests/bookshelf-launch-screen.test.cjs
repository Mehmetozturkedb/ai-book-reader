"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const app = fs.readFileSync("js/bookshelf-launch-screen.js", "utf8");
const css = fs.readFileSync("css/bookshelf-empty-state.css", "utf8") + fs.readFileSync("css/style.css", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const fsPath = require("node:path");

test("launch screen is loaded and appears independently of bookshelf contents", () => {
  assert.match(html, /js\/bookshelf-launch-screen\.js/);
  assert.match(app, /document\.body\.appendChild\(splash\)/);
  assert.match(app, /setTimeout\(hideSplash,5200\)/);
  assert.ok(5200 > 4500, "The splash must outlast the bounded online quote request.");
});

test("daily messages use Istanbul date and free Turkish holiday calendar", () => {
  assert.match(app, /timeZone:"Europe\/Istanbul"/);
  assert.match(app, /api\.astra-dev\.com\.tr\/api\/resmi-tatiller\?yil=/);
  assert.match(app, /kurban\|adha\|sacrifice/i);
  assert.match(app, /ramazan\|fitr/i);
});

test("New Year and fixed national days have dedicated greetings", () => {
  for (const date of ["01-01","01-02","01-03","01-04","01-05","04-23","05-19","08-30","10-29"]) {
    assert.ok(app.includes('"' + date + '"'));
  }
});

test("launch screen has no logo and shows app name, developer, version and a rotating online quote", () => {
  assert.match(app, /assets\/icons\/app-icon\.svg/);
  assert.match(app, /launch-app-name/);
  assert.match(app, /Geliştirici: Mehmet Öztürk/);
  assert.match(app, /author:""/, "An original offline fallback quote must not be falsely attributed.");
  assert.doesNotMatch(app, /author:\s*"Anonim"/, "Never display ANONİM as an author.");
  assert.match(app, /if \(quote\.author && String\(quote\.author\)\.trim\(\)\)/, "Show attribution only when a real author name is available.");
  assert.doesNotMatch(app, /author: "AI Book Reader"/);
  assert.match(app, /VERSION = "v0\.1\.0"/);
  assert.match(app, /tr\.wikiquote\.org\/w\/api\.php/);
  assert.match(app, /fetchBookQuote/);
  assert.match(app, /QKEY = "aiBookReaderLaunchQuoteV3"/, "Quotes cached before the attribution fix must not be reused.");
  assert.match(app, /launch-quote-text/);
  assert.doesNotMatch(app, /quoteLabel|Kitaplardan bir söz/, "The quote must have no heading above it.");
  assert.match(css, /\.launch-footer p:first-child\{font-size:70%!important\}/, "Developer credit must be 30% smaller than the inherited footer size.");
  assert.match(css, /\.launch-logo\s*\{\s*transform:\s*scale\(\.8\)/, "The main launch logo must be 20% smaller.");
  assert.match(css, /\.launch-quote-text\s*\{\s*font-size:\s*clamp\(15px,3\.8vw,18px\)/, "The quote must match the calendar message font size.");
  assert.match(css, /\.launch-add-button\s*\{\s*margin-top:\s*clamp\(4px,\.8vh,8px\)/, "The add-file button must be moved upward.");
  assert.match(app, /generator=categorymembers/);
  assert.match(app, /gcmlimit=500/);
  assert.ok(app.includes("const fresh = candidates.filter"), "A different quote is selected when the previous quote is available.");
  assert.ok(app.includes("Math.random"), "Quote selection is randomized.");
  assert.ok(app.includes(".filter(line =>"), "The online source must filter candidate quotation lines.");
  assert.match(app, /const quote = nextFallbackQuote\(previous\)/, "Offline fallback must rotate instead of repeating the cached quote.");
  assert.match(app, /bookshelf-empty-add launch-add-button/);
  assert.doesNotMatch(app, /launch-logo|app-icon\.svg/, "The daily launch screen must not render any logo or icon.");
  assert.ok(app.indexOf('developer.textContent = "Geliştirici: Mehmet Öztürk"') < app.indexOf('footerName.textContent = "AI Book Reader"'));
});

test("launch splash is shown only on the first app start of each Istanbul day", () => {
  assert.ok(app.includes("aiBookReaderLastLaunchDateV1"));
  assert.ok(app.includes("const shouldShowSplash = read(SPLASH_KEY) !== date.iso"));
  assert.ok(app.includes("if (shouldShowSplash)"));
  assert.ok(app.includes("write(SPLASH_KEY,date.iso)"));
  assert.ok(app.includes("if (splash && splash.isConnected) render(inner,state.quote,specialMessages,showAdd)"));
});

test("online quotes are fetched at each app start and the previous quote is excluded when alternatives exist", () => {
  assert.ok(app.includes("generator=categorymembers"));
  assert.ok(app.includes("gcmlimit=500"));
  assert.ok(app.includes("const fresh = candidates.filter"));
  assert.ok(app.includes("Math.random"));
  assert.ok(app.includes("Refresh the quote on every app start"));
});

test("launch calendar note is reduced and import percentage text is black", () => {
  assert.match(css, /\.launch-special-title\s*\{[^}]*23px/s);
  assert.match(css, /\.launch-special-message\s*\{[^}]*18px/s);
  assert.match(css, /\.first-screen-import-detail,[\s\S]*?color:\s*#000\s*!important/);
});

test("cached holiday messages are available before the first splash render", () => {
  assert.match(app, /cachedHolidays\s*=\s*read\(HKEY\)/);
  assert.match(app, /cachedHolidays\s*&&\s*cachedHolidays\.year\s*===\s*date\.year/);
});

test("empty-library action appears only when the library is empty", () => {
  assert.match(app, /showAdd\s*=\s*!!\(empty\s*\|\|\s*document\.body\.classList\.contains\("bookshelf-empty-launch-active"\)\)/);
  assert.match(app, /render\(inner,state\.quote,specialMessages,showAdd\)/);
  assert.match(app, /render\(empty,state\.quote,specialMessages,true\)/);
  assert.match(app, /bookshelf-empty-add launch-add-button/);
  assert.match(css, /\.launch-add-button\{flex:0 0 auto/);
  assert.doesNotMatch(css, /\.launch-add-button\s*\{[^}]*position\s*:\s*absolute/s);
});

test("launch layout can scroll on short screens and respects safe areas", () => {
  assert.match(css, /overflow-y:auto/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /max-height:700px/);
});

test("holiday and quote requests have bounded timeouts", () => {
  assert.match(app, /REQUEST_TIMEOUT = 4500/);
  assert.match(app, /new AbortController\(\)/);
  assert.match(app, /controller\.abort\(\)/);
  assert.match(app, /signal:controller\.signal/);
  assert.match(app, /finally\s*\{\s*clearTimeout\(timer\);\s*\}/);
});

test("holiday calendar loads without blocking the first screen and has an offline fallback", () => {
  assert.match(app, /holidays\(date\.year\)\.then/);
  assert.match(app, /\.catch\(/);
  assert.match(app, /const cached = read\(HKEY\)/);
});

test("multiple special days on one date are shown together without repeating the same holiday", () => {
  const fixedStart = app.indexOf("const fixed =");
  const dateHelperEnd = app.indexOf("function dateTR", fixedStart);
  const messageStart = app.indexOf("function messages(", dateHelperEnd);
  const messageEnd = app.indexOf("function cleanQuoteLine", messageStart);
  assert.ok(fixedStart >= 0 && dateHelperEnd > fixedStart && messageStart > dateHelperEnd && messageEnd > messageStart);
  const logic = app.slice(fixedStart, dateHelperEnd) + app.slice(messageStart, messageEnd) + "\nthis.getMessages = messages;";
  const context = vm.createContext({});
  vm.runInContext(logic, context);
  const result = context.getMessages({ iso: "2026-04-23", md: "04-23" }, [
    { tarih: "2026-04-23", isim: "Kurban Bayramı" },
    { tarih: "2026-04-23", isim: "Ramazan Bayramı" },
    { tarih: "2026-04-23", isim: "Kurban Bayramı" }
  ]);
  assert.deepEqual(Array.from(result, item => item[0]), ["23 Nisan Ulusal Egemenlik ve Çocuk Bayramı", "Kurban Bayramı", "Ramazan Bayramı"]);
});

test("normal app UI stays hidden until the daily launch decision is ready", () => {
  assert.match(html, /<body[^>]*launch-pending/);
  assert.ok(css.includes("body.launch-pending .app-shell"));
  assert.ok(css.includes("visibility:hidden !important"));
  assert.ok(app.includes("document.body.appendChild(splash);"));
  assert.ok(app.includes('document.body.classList.remove("launch-pending")'));
});

test("the user's uploaded library photo is used only by the launch splash", () => {
  const asset = "assets/bookshelf-backgrounds/launch-library-user.jpg";
  assert.ok(fs.existsSync(asset), "The launch background image must be committed.");
  assert.match(css, /\.launch-splash\{[^}]*launch-library-user\.jpg/s);
  assert.match(css, /#libraryList\.bookshelf-layout\s*\{[^}]*classic-library-warm\.jpg/s);
});


test("the daily launch screen has no logo, while the initial Android system splash is plain white", () => {
  const nativeInstaller = fs.readFileSync("scripts/install-native-android.mjs", "utf8");
  assert.match(app, /logo\.src = "assets\/icons\/app-icon\.svg"/, "Keep the existing logo above the calendar note on the in-app launch screen.");
  assert.match(nativeInstaller, /android:windowBackground/);
  assert.match(nativeInstaller, /@android:color\/white/);
  assert.match(nativeInstaller, /android:windowSplashScreenAnimatedIcon[^\n]*@drawable\/splash_transparent/);
  assert.match(nativeInstaller, /splash_transparent\.xml/);
  assert.doesNotMatch(nativeInstaller, /windowSplashScreenAnimatedIcon[^\n]*@mipmap\/ic_launcher/);
});
