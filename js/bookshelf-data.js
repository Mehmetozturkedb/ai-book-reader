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

  root.BookShelfData = Object.freeze({ categoryFor, categoriesFor });
})(typeof window !== "undefined" ? window : globalThis);
