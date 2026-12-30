(function () {
  "use strict";
  function findMatches(chapters, query) {
    const needle = String(query || "").trim().toLocaleLowerCase("tr-TR");
    if (!needle || !Array.isArray(chapters)) return [];
    const results = [];
    chapters.forEach((chapter, ci) => {
      (chapter.paragraphs || []).forEach((paragraph, pi) => {
        const text = String(paragraph || "");
        const haystack = text.toLocaleLowerCase("tr-TR");
        let from = 0;
        let index = haystack.indexOf(needle, from);
        while (index !== -1) {
          results.push({ ci, pi, offset: index });
          from = index + Math.max(needle.length, 1);
          index = haystack.indexOf(needle, from);
        }
      });
    });
    return results;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { findMatches };
  if (typeof window !== "undefined") window.BookSearch = { findMatches };
})();