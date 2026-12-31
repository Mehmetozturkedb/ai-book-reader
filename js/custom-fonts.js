(function () {
  "use strict";
  const DB_NAME = "aiBookReaderCustomFonts";
  const STORE = "fonts";
  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Font veritabanı açılamadı."));
    });
  }
  async function transaction(mode, action) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Font kaydedilemedi."));
      tx.oncomplete = () => db.close();
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  function safeName(name) { return String(name || "Özel yazı tipi").replace(/[<>"]/g, "").slice(0, 100); }
  const activeUrls = new Map();
  async function save(file) {
    const allowed = /\.(ttf|otf|woff2?)$/i;
    if (!file || !allowed.test(file.name)) throw new Error("Lütfen TTF, OTF, WOFF veya WOFF2 dosyası seç.");
    if (file.size > 15 * 1024 * 1024) throw new Error("Font dosyası 15 MB sınırını aşamaz.");
    const id = "custom-font-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    await transaction("readwrite", store => store.put({ id, name: safeName(file.name), blob: file, type: file.type || "font/ttf" }));
    return { id, name: safeName(file.name) };
  }
  async function restore(id) {
    const item = await transaction("readonly", store => store.get(id));
    if (!item || !item.blob) return null;
    return { id: item.id, name: item.name };
  }
  async function list() {
    const items = await transaction("readonly", store => store.getAll());
    return (items || []).filter(item => item && item.blob).map(item => ({ id: item.id, name: item.name || "Özel yazı tipi" }));
  }
  async function apply(id) {
    const item = await transaction("readonly", store => store.get(id));
    if (!item || !item.blob) throw new Error("Eklenen font bulunamadı. Lütfen yeniden ekle.");
    if (activeUrls.has(id)) URL.revokeObjectURL(activeUrls.get(id));
    const url = URL.createObjectURL(item.blob);
    activeUrls.set(id, url);
    const family = "UserAddedFont";
    const face = new FontFace(family, 'url("' + url + '")');
    await face.load();
    document.fonts.add(face);
    document.documentElement.style.setProperty("--reader-font", '"' + family + '", sans-serif');
    return true;
  }
  const FREE_FONTS = [
    { id: "custom-font-free-vollkorn", name: "Vollkorn.ttf", file: "https://raw.githubusercontent.com/google/fonts/main/ofl/vollkorn/Vollkorn%5Bwght%5D.ttf", license: "https://raw.githubusercontent.com/google/fonts/main/ofl/vollkorn/OFL.txt" },
    { id: "custom-font-free-literata", name: "LiterataRegular-jMG7.ttf", file: "https://raw.githubusercontent.com/google/fonts/main/ofl/literata/Literata%5Bopsz%2Cwght%5D.ttf", license: "https://raw.githubusercontent.com/google/fonts/main/ofl/literata/OFL.txt" },
    { id: "custom-font-free-carrois", name: "CARROISGOTHICSC-REGULAR.TTF", file: "https://raw.githubusercontent.com/google/fonts/main/ofl/carroisgothicsc/CarroisGothicSC-Regular.ttf", license: "https://raw.githubusercontent.com/google/fonts/main/ofl/carroisgothicsc/OFL.txt" },
    { id: "custom-font-free-cutive", name: "CutiveMono.ttf", file: "https://raw.githubusercontent.com/google/fonts/main/ofl/cutivemono/CutiveMono-Regular.ttf", license: "https://raw.githubusercontent.com/google/fonts/main/ofl/cutivemono/OFL.txt" },
    { id: "custom-font-free-dancing", name: "DancingScript-Regular.ttf", file: "https://raw.githubusercontent.com/google/fonts/main/ofl/dancingscript/DancingScript%5Bwght%5D.ttf", license: "https://raw.githubusercontent.com/google/fonts/main/ofl/dancingscript/OFL.txt" }
  ];
  async function installFreeFonts(onProgress) {
    const installed = [], failed = [];
    for (let index = 0; index < FREE_FONTS.length; index++) {
      const font = FREE_FONTS[index];
      try {
        let existing = await transaction("readonly", store => store.get(font.id));
        if (!existing || !existing.blob || !existing.license) {
          const responses = await Promise.all([fetch(font.file), fetch(font.license)]);
          if (!responses[0].ok || !responses[1].ok) throw new Error("İndirme sunucusuna ulaşılamadı.");
          const blob = await responses[0].blob();
          const license = await responses[1].text();
          if (!blob.size || blob.size > 15 * 1024 * 1024) throw new Error("Font dosyası geçersiz veya 15 MB sınırını aşıyor.");
          await transaction("readwrite", store => store.put({ id: font.id, name: font.name, blob, type: "font/ttf", license, licenseUrl: font.license, sourceUrl: font.file }));
        }
        installed.push({ id: font.id, name: font.name });
      } catch (error) {
        failed.push({ name: font.name, message: error && error.message ? error.message : "İndirilemedi." });
      }
      if (typeof onProgress === "function") onProgress(index + 1, FREE_FONTS.length, font.name);
    }
    return { installed, failed };
  }
  window.ReaderCustomFonts = { save, restore, list, apply, installFreeFonts };
})();