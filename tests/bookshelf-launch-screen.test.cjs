"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const app = fs.readFileSync("js/bookshelf-launch-screen.js", "utf8");
const css = fs.readFileSync("css/bookshelf-empty-state.css", "utf8");
const html = fs.readFileSync("index.html", "utf8");

test("launch screen is loaded and appears independently of bookshelf contents", () => {
  assert.match(html, /js\/bookshelf-launch-screen\.js/);
  assert.match(app, /document\.body\.append\(splash\)/);
  assert.match(app, /setTimeout\(hideSplash,3200\)/);
});
test("daily messages use Istanbul date and free Turkish holiday calendar", () => {
  assert.match(app, /timeZone:"Europe\/Istanbul"/);
  assert.match(app, /api\.astra-dev\.com\.tr\/api\/resmi-tatiller\?yil=/);
  assert.match(app, /kurban\|adha\|sacrifice/i);
  assert.match(app, /ramazan\|fitr/i);
});
test("New Year and fixed national days have dedicated greetings", () => {
  for (const date of ["01-01","01-02","01-03","01-04","01-05","04-23","05-19","08-30","10-29"]) assert.ok(app.includes('"'+date+'"'));
});
test("book quote is retrieved from a free Turkish endpoint, cached, and shown immediately on offline startup", () => {
  assert.match(app, /api\.astra-dev\.com\.tr\/api\/atasozu\?ara=kitap/);
  assert.match(app, /aiBookReaderLaunchQuoteV1/);
  assert.match(app, /çevrimdışı söz/);
  assert.match(app, /cachedQuote=read\(QKEY\)/, "The last saved quote must be read before the splash is first rendered.");
  assert.match(app, /quote:cachedQuote&&cachedQuote\.text\?cachedQuote:/);
});
test("cached holiday messages are available before the first splash render", () => {
  assert.match(app, /cachedHolidays=read\(HKEY\)/);
  assert.match(app, /cachedHolidays&&cachedHolidays\.year===d\.year&&Array\.isArray\(cachedHolidays\.items\)\?cachedHolidays\.items:\[\]/);
});
test("empty-library action appears on the splash and empty state only when the library is empty", () => {
  assert.match(app, /showAdd=!!\(empty\|\|document\.body\.classList\.contains\("bookshelf-empty-launch-active"\)\)/);
  assert.match(app, /render\(inner,state\.quote,msg,showAdd\)/);
  assert.match(app, /render\(empty,state\.quote,msg,true\)/);
  assert.match(app, /if\(node\)\{paint\(\);observer\.disconnect\(\);observer=null;\}/);
  assert.match(app, /bookshelf-empty-add launch-add-button/);
  assert.match(css, /\.launch-add-button\{flex:0 0 auto/);
  assert.doesNotMatch(css, /\.launch-add-button\s*\{[^}]*position\s*:\s*absolute/s);
});
test("launch screen contains separate logo, special-day, quote, developer and version slots", () => {
  for (const name of ["launch-logo","launch-special","launch-quote","launch-footer","Geliştirici: Mehmet Öztürk","v0.1.0"]) assert.ok(app.includes(name));
  assert.match(css, /\.launch-special/);
  assert.match(css, /\.launch-quote/);
  assert.match(css, /\.launch-footer/);
});
test("launch layout can scroll on short screens and respects safe areas", () => {
  assert.match(css, /overflow-y:auto/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /max-height:700px/);
});
test("external requests have a bounded timeout and always clear their timer", () => {
  assert.match(app, /REQUEST_TIMEOUT=4500/);
  assert.match(app, /new AbortController\(\)/);
  assert.match(app, /controller\.abort\(\)/);
  assert.match(app, /signal:controller\.signal/);
  assert.match(app, /finally\{clearTimeout\(timer\);\}/);
});
test("book quote and holiday calendar load independently without blocking each other", () => {
  assert.match(app, /quote\(d\)\.then\(q=>\{/);
  assert.match(app, /holidays\(d\.year\)\.then\(items=>\{/);
  assert.doesNotMatch(app, /Promise\.all\(\[quote\(d\),\s*holidays/);
  assert.match(app, /\.catch\(/);
});

test("multiple special days on one date are shown together without repeating the same holiday", () => {
  const fixedStart = app.indexOf("const fixed=");
  const dateHelperEnd = app.indexOf("function dateTR", fixedStart);
  const messageStart = app.indexOf("function messages(", dateHelperEnd);
  const messageEnd = app.indexOf("\nfunction render", messageStart);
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
