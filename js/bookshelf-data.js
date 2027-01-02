(function (root) {
  "use strict";

  function folderCategory(book) {
    const parts = String(book && book.filePath || "").replace(/\\/g, "/").split("/").filter(Boolean);
    return parts.length > 2 ? parts.slice(1, -1).join(" › ") : "";
  }

  function categoryFor(book, savedBookGenres) {
    const genres = savedBookGenres && typeof savedBookGenres === "object" ? savedBookGenres : {};
    return folderCategory(book) || genres[book && book.id] || "Diğer";
  }

  function categoriesFor(books, savedBookGenres) {
    const items = Array.isArray(books) ? books : [];
    return Array.from(new Set(items.map(book => categoryFor(book, savedBookGenres))))
      .sort((a, b) => a.localeCompare(b, "tr"));
  }

  function coverPresentation(book) {
    const title = String(book && (book.title || book.fileName) || "Kitap").replace(/\.[^.]+$/, "");
    const words = title.trim().split(/\s+/).filter(Boolean);
    const initials = (words.length > 1 ? words[0][0] + words[1][0] : title.slice(0, 2)).toLocaleUpperCase("tr-TR");
    const hash = Array.from(title).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
    return Object.freeze({
      title,
      initials,
      hueA: hash % 360,
      hueB: (hash + 53) % 360
    });
  }

  function cardMetadata(book, category) {
    const hasProgress = Number(book && book.chapterIndex || 0) > 0 || Number(book && book.paragraphIndex || 0) > 0;
    return Object.freeze({
      bookId: String(book && book.id || ""),
      addedAt: String(book && book.updatedAt || 0),
      pinned: String(Boolean(book && book.pinned)),
      bookTitle: String(book && (book.title || book.fileName) || ""),
      genre: String(category || "Diğer"),
      filePath: String(book && book.filePath || ""),
      fileName: String(book && book.fileName || ""),
      author: String(book && book.author || ""),
      series: String(book && book.series || ""),
      rating: String(book && (book.ratingScore || book.ratingStars) || 0),
      lastRead: String(book && (book.lastReadAt || book.updatedAt) || 0),
      readState: book && book.completed ? "finished" : hasProgress ? "reading" : "unread",
      completed: book && book.completed ? "true" : ""
    });
  }

  root.BookShelfData = Object.freeze({ categoryFor, categoriesFor, coverPresentation, cardMetadata });
})(typeof window !== "undefined" ? window : globalThis);
