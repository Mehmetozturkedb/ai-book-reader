(function () {
  "use strict";
  const DB = "aiBookReaderBookmarks";
  let opening;
  function open() {
    if (opening) return opening;
    if (!window.indexedDB) return Promise.reject(new Error("Yer imleri bu tarayıcıda desteklenmiyor."));
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("items")) request.result.createObjectStore("items", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => { opening = null; reject(request.error); };
    });
    return opening;
  }
  async function transact(mode, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("items", mode);
      const request = action(tx.objectStore("items"));
      let value;
      request.onsuccess = () => { value = request.result; };
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  window.Bookmarks = {
    save(item) {
      if (!item || !item.bookId || !Number.isInteger(item.chapterIndex) || !Number.isInteger(item.paragraphIndex)) return Promise.reject(new Error("Yer imi bilgileri eksik."));
      return transact("readwrite", store => store.put({ ...item, id: item.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), createdAt: Date.now() }));
    },
    list(bookId) { return transact("readonly", store => store.getAll()).then(items => items.filter(item => item.bookId === bookId).sort((a,b) => a.createdAt-b.createdAt)); },
    remove(id) { return transact("readwrite", store => store.delete(id)); }
  };
})();