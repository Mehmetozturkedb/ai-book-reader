(function () {
  "use strict";
  const DB_NAME = "aiBookReaderLibrary";
  const DB_VERSION = 1;
  const STORE = "books";
  let dbPromise = null;

  function openDatabase() {
    if (dbPromise) return dbPromise;
    if (!window.indexedDB) return Promise.reject(new Error("Bu tarayıcı cihaz içi kitaplığı desteklemiyor."));
    dbPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: "id" });
          store.createIndex("updatedAt", "updatedAt", { unique: false });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); dbPromise = null; };
        resolve(db);
      };
      request.onerror = () => { dbPromise = null; reject(request.error || new Error("Kitaplık açılamadı.")); };
      request.onblocked = () => { dbPromise = null; reject(new Error("Kitaplık başka bir sekmede açık. Diğer sekmeyi kapatıp tekrar deneyin.")); };
    });
    return dbPromise;
  }

  async function request(mode, action) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      let req;
      let result;
      let settled = false;
      const fail = (error) => {
        if (settled) return;
        settled = true;
        reject(error || new Error("Kitaplık işlemi başarısız."));
      };
      try { req = action(store); }
      catch (error) { fail(error); return; }
      req.onsuccess = () => { result = req.result; };
      req.onerror = () => fail(req.error);
      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      tx.onerror = () => fail(tx.error);
      tx.onabort = () => fail(tx.error || new Error("Kitaplık işlemi iptal edildi."));
    });
  }

  const api = {
    save(record) {
      if (!record || !record.id || !record.blob) return Promise.reject(new Error("Kitap kaydı veya dosya verisi eksik."));
      return request("readwrite", store => store.put(record));
    },
    list() {
      return request("readonly", store => store.getAll()).then(items =>
        items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      );
    },
    get(id) {
      return request("readonly", store => store.get(id));
    },
    updateProgress(id, chapterIndex, paragraphIndex, completed) {
      return openDatabase().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        let updated = false;
        let settled = false;
        const fail = error => {
          if (settled) return;
          settled = true;
          reject(error || new Error("Okuma konumu kaydedilemedi."));
        };
        const getRequest = store.get(id);
        getRequest.onsuccess = () => {
          const record = getRequest.result;
          if (!record) return;
          record.chapterIndex = Math.max(0, Number(chapterIndex) || 0);
          record.paragraphIndex = Math.max(0, Number(paragraphIndex) || 0);
          record.completed = Boolean(completed);
          record.updatedAt = Date.now();
          updated = true;
          const putRequest = store.put(record);
          putRequest.onerror = () => fail(putRequest.error);
        };
        getRequest.onerror = () => fail(getRequest.error);
        tx.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(updated);
        };
        tx.onerror = () => fail(tx.error);
        tx.onabort = () => fail(tx.error || new Error("Okuma konumu işlemi iptal edildi."));
      }));
    },
    updateBookmark(id, chapterIndex, paragraphIndex) {
      return openDatabase().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        let settled = false;
        const fail = error => {
          if (settled) return;
          settled = true;
          reject(error || new Error("Yer imi kaydedilemedi."));
        };
        const getRequest = store.get(id);
        getRequest.onsuccess = () => {
          const record = getRequest.result;
          if (!record) return;
          record.bookmark = {
            chapterIndex: Math.max(0, Number(chapterIndex) || 0),
            paragraphIndex: Math.max(0, Number(paragraphIndex) || 0),
            savedAt: Date.now()
          };
          const putRequest = store.put(record);
          putRequest.onerror = () => fail(putRequest.error);
        };
        getRequest.onerror = () => fail(getRequest.error);
        tx.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(true);
        };
        tx.onerror = () => fail(tx.error);
        tx.onabort = () => fail(tx.error || new Error("Yer imi işlemi iptal edildi."));
      }));
    },
    remove(id) {
      return request("readwrite", store => store.delete(id));
    }
  };
  window.BookLibrary = api;
})();
