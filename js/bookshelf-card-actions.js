(function (root) {
  "use strict";

  function createActions(book, handlers) {
    const run = handlers || {};
    return [
      { label: book && book.pinned ? "Üstten kaldır" : "Başa tuttur", run: run.togglePinned },
      { label: "Kitap bilgisi", run: run.showInfo },
      { label: "Kapak ekle", run: run.addCover },
      { label: "Kitabı gönder", run: run.sendBook },
      { label: "Kitap kapağı indir", run: run.downloadCover },
      { label: "Kitabı sil", danger: true, run: run.deleteBook }
    ];
  }

  root.BookShelfCardActions = Object.freeze({ createActions });
})(typeof window !== "undefined" ? window : globalThis);
