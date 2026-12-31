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
  window.ReaderCustomFonts = { save, restore, apply };
})();