(function () {
  "use strict";
  const list = document.getElementById("libraryList");
  const panel = document.getElementById("libraryPanel");
  if (!list) return;
  const GENRES_KEY = "aiBookReaderGenres";
  const BOOK_GENRES_KEY = "aiBookReaderBookGenres";
  const SETTINGS_KEY = "aiBookReaderShelfSettings";
  const BACKGROUND_KEY = "aiBookReaderShelfBackground";
  const DEFAULT_PHOTO_MIGRATION_KEY = "aiBookReaderOriginalShelfPhotoV1";
  const defaults = ["Dram", "Gerilim", "Biyografi", "Distopya", "Fantastik", "Bilim kurgu", "Tarih", "Şiir"];
  let rendering = false;
  const allCards = new Map();
  const ORDER_KEY = "aiBookReaderBookOrder";
  const $ = (id) => document.getElementById(id);
  function read(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value == null ? fallback : value; }
    catch (_) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* Storage may be unavailable. */ }
  }
  function genres() {
    const stored = read(GENRES_KEY, defaults);
    return Array.isArray(stored) ? stored.filter((v) => typeof v === "string" && v.trim()).slice(0, 40) : defaults.slice();
  }
  function bookGenres() { return read(BOOK_GENRES_KEY, {}); }
  function bookOrder() { const value = read(ORDER_KEY, []); return Array.isArray(value) ? value.filter((id) => typeof id === "string") : []; }
  function saveBookOrder(ids) { write(ORDER_KEY, ids); }
  function settings() { return read(SETTINGS_KEY, { shelves: 5, perShelf: 4, template: "wood" }); }
  function addOrderControls(card) {
    if (card.querySelector(".book-card-order")) return;
    const controls = document.createElement("div");
    controls.className = "book-card-order";
    const up = document.createElement("button");
    up.type = "button"; up.className = "btn btn-ghost"; up.textContent = "↑";
    up.setAttribute("aria-label", "Kitabı bir sıra yukarı taşı");
    up.title = "Bir sıra yukarı";
    const down = document.createElement("button");
    down.type = "button"; down.className = "btn btn-ghost"; down.textContent = "↓";
    down.setAttribute("aria-label", "Kitabı bir sıra aşağı taşı");
    down.title = "Bir sıra aşağı";
    up.addEventListener("click", () => moveBook(card.dataset.bookId, -1));
    down.addEventListener("click", () => moveBook(card.dataset.bookId, 1));
    controls.append(up, down);
    const info = card.querySelector(".library-item-info");
    if (info) info.appendChild(controls); else card.appendChild(controls);
  }
  function moveBook(bookId, direction) {
    const ids = Array.from(allCards.keys());
    const stored = bookOrder();
    const ordered = stored.filter((id) => ids.includes(id));
    ids.forEach((id) => { if (!ordered.includes(id)) ordered.push(id); });
    const index = ordered.indexOf(bookId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    saveBookOrder(ordered);
    render();
  }
  function fillGenreFilter() {
    const filter = $("bookshelfGenreFilter");
    if (!filter) return;
    const selected = filter.value || "all";
    filter.replaceChildren();
    [["all", "Tüm kitaplar"], ["read", "Okuduklarım"]].concat(genres().map((g) => [g, g])).forEach(([value, label]) => {
      const option = document.createElement("option"); option.value = value; option.textContent = label; filter.appendChild(option);
    });
    filter.value = Array.from(filter.options).some((o) => o.value === selected) ? selected : "all";
  }
  function coverInitials(title) {
    const words = String(title || "AI").trim().split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toLocaleUpperCase("tr-TR");
  }
  function applyGenresToCards(cards) {
    const mapping = bookGenres(), options = genres();
    cards.forEach((card) => {
      if (card.classList.contains("moon-book-card")) return;
      addOrderControls(card);
      if (card.querySelector(".book-card-genre")) return;
      const info = card.querySelector(".library-item-info");
      const title = info && info.querySelector("strong");
      if (!card.querySelector(".book-card-cover-image")) {
        const cover = document.createElement("div"); cover.className = "book-card-cover";
        cover.textContent = coverInitials(title ? title.textContent : "");
        const hash = Array.from(String(title ? title.textContent : "book")).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
        cover.style.setProperty("--book-cover-a", "hsl(" + (hash % 360) + " 35% 42%)");
        cover.style.setProperty("--book-cover-b", "hsl(" + ((hash + 47) % 360) + " 28% 22%)");
        card.prepend(cover);
      }
      const ratingWrap = document.createElement("div"); ratingWrap.className = "book-rating-controls";
      const ratings = read("aiBookReaderRatings", {});
      const savedRating = ratings[card.dataset.bookId] || {};
      const stars = document.createElement("select"); stars.className = "book-rating-stars"; stars.setAttribute("aria-label", "10 üzerinden yıldız puanı");
      const noStar = document.createElement("option"); noStar.value = ""; noStar.textContent = "Yıldız puanı"; stars.appendChild(noStar);
      for (let score = 1; score <= 10; score++) { const option = document.createElement("option"); option.value = String(score); option.textContent = "★".repeat(score) + "☆".repeat(10-score) + " (" + score + "/10)"; stars.appendChild(option); }
      stars.value = savedRating.stars ? String(savedRating.stars) : "";
      const numeric = document.createElement("input"); numeric.type = "number"; numeric.min = "1"; numeric.max = "100"; numeric.step = "1"; numeric.placeholder = "0–100"; numeric.className = "book-rating-number"; numeric.setAttribute("aria-label", "100 üzerinden puan");
      numeric.value = savedRating.score == null ? "" : String(savedRating.score);
      const saveRating = () => { const next = read("aiBookReaderRatings", {}); next[card.dataset.bookId] = { stars: stars.value ? Number(stars.value) : null, score: numeric.value === "" ? null : Math.max(1, Math.min(100, Number(numeric.value))) }; write("aiBookReaderRatings", next); };
      stars.addEventListener("change", saveRating); numeric.addEventListener("change", saveRating);
      ratingWrap.append(stars, numeric);
      const select = document.createElement("select"); select.className = "book-card-genre"; select.setAttribute("aria-label", "Kitap türü");
      const empty = document.createElement("option"); empty.value = ""; empty.textContent = "Tür seç"; select.appendChild(empty);
      options.forEach((genre) => { const option = document.createElement("option"); option.value = genre; option.textContent = genre; select.appendChild(option); });
      select.value = mapping[card.dataset.bookId] || "";
      select.addEventListener("change", () => {
        const next = bookGenres();
        if (select.value) next[card.dataset.bookId] = select.value; else delete next[card.dataset.bookId];
        write(BOOK_GENRES_KEY, next);
        render();
      });
      const actions = card.querySelector(".library-item-actions");
      if (actions) { card.insertBefore(select, actions); card.insertBefore(ratingWrap, actions); }
      else { card.append(select, ratingWrap); }
      card.classList.add("book-card");
    });
  }
  function render() {
    // The app's Moon bookshelf owns its nested shelf/card DOM. Never let this
    // legacy flat-list renderer move or replace those native book cards.
    if (panel && panel.classList.contains("moon-fullscreen-library")) return;
    if (rendering) return;
    const cards = Array.from(list.querySelectorAll(".library-item"));
    if (!cards.length && !allCards.size) return;
    rendering = true;
    try {
      applyGenresToCards(cards);
      const directCards = Array.from(list.querySelectorAll(":scope > .library-item"));
      if (directCards.length) directCards.forEach((card) => allCards.set(card.dataset.bookId, card));
      const currentCards = Array.from(allCards.values());
      const storedOrder = bookOrder();
      const orderedIds = storedOrder.filter((id) => allCards.has(id));
      currentCards.forEach((card) => { if (!orderedIds.includes(card.dataset.bookId)) orderedIds.push(card.dataset.bookId); });
      const byId = new Map(currentCards.map((card) => [card.dataset.bookId, card]));
      const orderedCards = orderedIds.map((id) => byId.get(id)).filter(Boolean).sort((a, b) => Number(b.dataset.pinned === "true") - Number(a.dataset.pinned === "true"));
      const mapping = bookGenres(), filter = $("bookshelfGenreFilter");
      const selected = filter ? filter.value : "all";
      const visible = orderedCards.filter((card) => selected === "all" || (selected === "read" ? card.dataset.completed === "true" : mapping[card.dataset.bookId] === selected));
      if (!visible.length) {
        const empty = document.createElement("p");
        empty.className = "bookshelf-empty-filter";
        empty.textContent = selected === "all" ? "Henüz kitap eklenmemiş." : "Bu türde henüz kitap yok.";
        list.classList.add("bookshelf-layout");
        list.replaceChildren(empty);
        return;
      }
      const controls = settings();
      const perShelf = Math.max(1, Math.min(12, Number($("booksPerShelf") && $("booksPerShelf").value) || controls.perShelf || 4));
      const requestedShelves = Math.max(1, Math.min(20, Number($("bookshelfCount") && $("bookshelfCount").value) || controls.shelves || 5));
      const shelfCount = Math.max(requestedShelves, Math.ceil(visible.length / perShelf));
      const template = ["wood", "walnut", "minimal"].includes(controls.template) ? controls.template : "wood";
      list.dataset.shelfTemplate = template;
      const customBackground = read(BACKGROUND_KEY, "");
      if (typeof customBackground === "string" && ["data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,"].some((prefix) => customBackground.startsWith(prefix))) {
        list.style.setProperty("--bookshelf-custom-image", 'url("' + customBackground + '")');
        list.dataset.customBackground = "true";
      } else {
        list.style.removeProperty("--bookshelf-custom-image");
        delete list.dataset.customBackground;
      }
      const templateSelect = $("bookshelfTemplateSelect");
      if (templateSelect && templateSelect.value !== template) templateSelect.value = template;
      const fragment = document.createDocumentFragment();
      for (let shelfIndex = 0; shelfIndex < shelfCount; shelfIndex++) {
        const shelf = document.createElement("section"); shelf.className = "bookshelf-shelf";
        const heading = document.createElement("div"); heading.className = "bookshelf-shelf-title";
        heading.textContent = "Raf " + (shelfIndex + 1); shelf.appendChild(heading);
        visible.slice(shelfIndex * perShelf, (shelfIndex + 1) * perShelf).forEach((card) => shelf.appendChild(card));
        fragment.appendChild(shelf);
      }
      list.classList.add("bookshelf-layout");
      list.replaceChildren(fragment);
    } finally { rendering = false; }
  }
  function addGenre() {
    const input = $("newGenreInput");
    const value = input && input.value.trim();
    if (!value) return;
    const next = genres();
    if (next.some((g) => g.toLocaleLowerCase("tr-TR") === value.toLocaleLowerCase("tr-TR"))) { input.value = ""; return; }
    if (next.length >= 40) { input.value = ""; return; }
    next.push(value); write(GENRES_KEY, next); input.value = ""; fillGenreFilter(); render();
  }
  function init() {
    // The Moon-style bookshelf is rendered by app.js. The legacy renderer
    // assumes direct .library-item children and would erase books nested in
    // .bookshelf-shelf wrappers, leaving only stale controls visible.
    if (panel && panel.classList.contains("moon-fullscreen-library")) return;
    // One-time migration: remove the previously saved shelf background so the
    // committed original bookshelf photo becomes visible on existing installs.
    try {
      if (localStorage.getItem(DEFAULT_PHOTO_MIGRATION_KEY) !== "1") {
        localStorage.removeItem(BACKGROUND_KEY);
        localStorage.setItem(DEFAULT_PHOTO_MIGRATION_KEY, "1");
      }
    } catch (_) { /* Storage may be unavailable. */ }
    const cfg = settings();
    if ($("bookshelfCount")) $("bookshelfCount").value = String(cfg.shelves || 5);
    if ($("booksPerShelf")) $("booksPerShelf").value = String(cfg.perShelf || 4);
    const templateSelect = $("bookshelfTemplateSelect");
    if (templateSelect) {
      templateSelect.value = ["wood", "walnut", "minimal"].includes(cfg.template) ? cfg.template : "wood";
      templateSelect.addEventListener("change", () => {
        const next = settings();
        next.template = templateSelect.value;
        write(SETTINGS_KEY, next);
        render();
      });
    }
    const backgroundInput = $("bookshelfBackgroundInput");
    const clearBackgroundButton = $("clearBookshelfBackgroundBtn");
    if (backgroundInput) backgroundInput.addEventListener("change", () => {
      const file = backgroundInput.files && backgroundInput.files[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
        backgroundInput.value = "";
        window.alert("Lütfen 8 MB altında JPG, PNG veya WebP görsel seçin.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const originalDataUrl = String(reader.result || "");
        if (!originalDataUrl.startsWith("data:image/")) {
          window.alert("Görsel dosyası okunamadı.");
          return;
        }
        // Preserve the user's exact selected image bytes: no canvas,
        // resizing, recompression, cropping, or color changes.
        if (originalDataUrl.length > 2500000) {
          window.alert("Görsel çok büyük. 8 MB altında daha küçük bir dosya deneyin.");
          return;
        }
        write(BACKGROUND_KEY, originalDataUrl);
        render();
      };
      reader.onerror = () => window.alert("Dosya okunamadı.");
      reader.readAsDataURL(file);
      backgroundInput.value = "";
    });
    if (clearBackgroundButton) clearBackgroundButton.addEventListener("click", () => {
      try { localStorage.removeItem(BACKGROUND_KEY); } catch (_) {}
      render();
    });
    fillGenreFilter();
    if ($("addGenreBtn")) $("addGenreBtn").addEventListener("click", addGenre);
    if ($("newGenreInput")) $("newGenreInput").addEventListener("keydown", (event) => { if (event.key === "Enter") addGenre(); });
    if ($("bookshelfGenreFilter")) $("bookshelfGenreFilter").addEventListener("change", render);
    ["bookshelfCount", "booksPerShelf"].forEach((id) => {
      const input = $(id);
      if (input) input.addEventListener("change", () => {
        const next = settings(); next[id === "bookshelfCount" ? "shelves" : "perShelf"] = Number(input.value) || (id === "bookshelfCount" ? 5 : 4);
        write(SETTINGS_KEY, next); render();
      });
    });
    const observer = new MutationObserver(() => {
      if (rendering) return;
      const directCards = Array.from(list.querySelectorAll(":scope > .library-item"));
      if (directCards.length) {
        allCards.clear();
        directCards.forEach((card) => allCards.set(card.dataset.bookId, card));
        render();
      } else if (list.querySelector(":scope > .placeholder")) {
        allCards.clear();
      }
    });
    observer.observe(list, { childList: true });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();