(function () {
  "use strict";
  const panel = document.getElementById("libraryPanel");
  const list = document.getElementById("libraryList");
  if (!panel || !list) return;
  panel.classList.add("moon-fullscreen-library");
  const oldToolbar = panel.querySelector(".bookshelf-toolbar");
  const oldHint = panel.querySelector(".bookshelf-hint");
  if (oldToolbar) oldToolbar.classList.add("bookshelf-settings-source");
  if (oldHint) oldHint.classList.add("bookshelf-settings-source");
  const genreSelect = document.getElementById("bookshelfGenreFilter");
  const ui = document.createElement("div");
  ui.className = "moon-library-controls";
  ui.innerHTML = '<div class="moon-control-left"><button type="button" class="moon-control-btn" id="moonGenreBtn">Tüm kitaplar <span aria-hidden="true">🔽</span></button><div class="moon-genre-menu" id="moonGenreMenu" hidden><div class="moon-menu-title">Kitap türü</div><div id="moonGenreOptions"></div><button type="button" class="moon-menu-reset" id="moonGenreReset">Bütün kitaplar</button></div></div><div class="moon-control-right"><button type="button" class="moon-control-btn moon-filter-btn" id="moonFilterBtn"><span aria-hidden="true">☷</span> Filtrele</button><button type="button" class="moon-control-btn" id="moonShelfSettingsBtn" aria-label="Raf ayarları">⚙</button></div>';
  const heading = panel.querySelector(".library-heading");
  if (heading) heading.insertAdjacentElement("afterend", ui); else panel.prepend(ui);
  const modal = document.createElement("div");
  modal.className = "moon-filter-backdrop";
  modal.id = "moonFilterBackdrop";
  modal.hidden = true;
  modal.innerHTML = '<section class="moon-filter-dialog" role="dialog" aria-modal="true" aria-labelledby="moonFilterTitle"><div class="moon-filter-heading"><h3 id="moonFilterTitle">Kitapları filtrele</h3><button type="button" id="moonFilterClose" aria-label="Kapat">×</button></div><div class="moon-filter-columns"><fieldset><legend>Şuna göre sırala</legend><label><input type="radio" name="moonSort" value="manual" checked> Özel sıralama</label><label><input type="radio" name="moonSort" value="title"> Kitap adı</label><label><input type="radio" name="moonSort" value="date"> Eklenme zamanı</label></fieldset><fieldset><legend>Okuma süzgeci</legend><label><input type="checkbox" id="moonUnread" checked> Okunmamış</label><label><input type="checkbox" id="moonReading" checked> Okunan</label><label><input type="checkbox" id="moonFinished" checked> Bitirilen</label></fieldset></div><div class="moon-filter-footer"><button type="button" class="moon-filter-clear" id="moonFilterClear">Temizle</button><button type="button" class="moon-filter-apply" id="moonFilterApply">Uygula</button></div></section>';
  panel.appendChild(modal);
  const genreMenu = ui.querySelector("#moonGenreMenu");
  const genreOptions = ui.querySelector("#moonGenreOptions");
  function syncGenres() {
    if (!genreSelect || !genreOptions) return;
    const genreButton = ui.querySelector("#moonGenreBtn");
    const selectedOption = genreSelect.options[genreSelect.selectedIndex];
    if (genreButton && selectedOption) genreButton.firstChild.textContent = selectedOption.textContent + " ";
    genreOptions.replaceChildren();
    Array.from(genreSelect.options).forEach((option) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "moon-genre-option";
      b.textContent = option.textContent;
      b.setAttribute("aria-pressed", String(genreSelect.value === option.value));
      b.addEventListener("click", () => {
        genreSelect.value = option.value;
        genreSelect.dispatchEvent(new Event("change", { bubbles: true }));
        syncGenres(); genreMenu.hidden = true;
      });
      genreOptions.appendChild(b);
    });
  }
  function refreshCover(card) {
    // Keep the real cover extracted from the user's PDF/EPUB. Never replace it
    // with generated decorative artwork.
    const realCover = card.querySelector(".book-card-cover-image");
    if (realCover) {
      realCover.classList.add("moon-book-cover-image");
      realCover.removeAttribute("aria-hidden");
      return;
    }
    const fallback = card.querySelector(".book-card-cover");
    if (fallback) fallback.classList.add("moon-book-cover-fallback");
  }
  function currentStates() {
    return {
      unread: document.getElementById("moonUnread").checked,
      reading: document.getElementById("moonReading").checked,
      finished: document.getElementById("moonFinished").checked
    };
  }
  function applyFilters() {
    const states = currentStates();
    const cards = Array.from(list.querySelectorAll(".book-card"));
    cards.forEach((card) => {
      const state = card.dataset.readState || (card.dataset.completed === "true" ? "finished" : "unread");
      card.hidden = !states[state];
    });
    // Keep all five shelf positions visible; books and their shelf stay
    // in the same scrolling list even when a shelf currently has no books.
    const sort = modal.querySelector('input[name="moonSort"]:checked')?.value || "manual";
    if (sort !== "manual") {
      const sorted = cards.slice().sort((a, b) => {
        if (a.dataset.pinned !== b.dataset.pinned) return a.dataset.pinned === "true" ? -1 : 1;
        const av = (a.dataset.bookTitle || "").toLocaleLowerCase("tr-TR");
        const bv = (b.dataset.bookTitle || "").toLocaleLowerCase("tr-TR");
        if (sort === "date") return Number(b.dataset.addedAt || 0) - Number(a.dataset.addedAt || 0);
        return av.localeCompare(bv, "tr");
      });
      const ids = sorted.map((card) => card.dataset.bookId);
      try { localStorage.setItem("aiBookReaderBookOrder", JSON.stringify(ids)); } catch (_) {}
      const fragment = document.createDocumentFragment();
      const shelves = Array.from({ length: 5 }, () => {
        const shelf = document.createElement("section");
        shelf.className = "bookshelf-shelf";
        fragment.appendChild(shelf);
        return shelf;
      });
      sorted.forEach((card, index) => {
        const shelfIndex = Math.min(4, Math.floor(index * 5 / Math.max(sorted.length, 1)));
        shelves[shelfIndex].appendChild(card);
      });
      list.replaceChildren(fragment);
    }
  }
  function decorate() {
    const cards = Array.from(list.querySelectorAll(".book-card"));
    cards.forEach((card) => {
      refreshCover(card);
      card.classList.add("moon-book-card");
      const title = card.querySelector(".library-item-info strong");
      if (title) title.setAttribute("title", title.textContent);
    });
    syncGenres();
    applyFilters();
  }
  ui.querySelector("#moonGenreBtn").addEventListener("click", () => {
    syncGenres(); genreMenu.hidden = !genreMenu.hidden;
  });
  ui.querySelector("#moonGenreReset").addEventListener("click", () => {
    genreSelect.value = "all"; genreSelect.dispatchEvent(new Event("change", { bubbles: true }));
    genreMenu.hidden = true; syncGenres();
  });
  ui.querySelector("#moonFilterBtn").addEventListener("click", () => { modal.hidden = false; });
  modal.querySelector("#moonFilterClose").addEventListener("click", () => { modal.hidden = true; });
  modal.addEventListener("click", (event) => { if (event.target === modal) modal.hidden = true; });
  modal.querySelector("#moonFilterApply").addEventListener("click", () => { applyFilters(); modal.hidden = true; });
  modal.querySelector("#moonFilterClear").addEventListener("click", () => {
    ["moonUnread", "moonReading", "moonFinished"].forEach((id) => { document.getElementById(id).checked = true; });
    modal.querySelector('input[name="moonSort"][value="manual"]').checked = true;
    applyFilters();
  });
  ui.querySelector("#moonShelfSettingsBtn").addEventListener("click", () => {
    if (oldToolbar) oldToolbar.classList.toggle("moon-settings-open");
  });
  if (genreSelect) genreSelect.addEventListener("change", syncGenres);
  const observer = new MutationObserver(() => {
    const cards = Array.from(list.querySelectorAll(".book-card"));
    if (cards.some((card) => !card.classList.contains("moon-book-card"))) decorate();
  });
  observer.observe(list, { childList: true, subtree: false });
  decorate();
})();