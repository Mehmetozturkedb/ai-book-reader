(function () {
  "use strict";
  const panel = document.getElementById("libraryPanel");
  const list = document.getElementById("libraryList");
  if (!panel || !list) return;
  const oldToolbar = panel.querySelector(".bookshelf-toolbar");
  const oldHint = panel.querySelector(".bookshelf-hint");
  if (oldToolbar) oldToolbar.classList.add("bookshelf-settings-source");
  if (oldHint) oldHint.classList.add("bookshelf-settings-source");
  const genreSelect = document.getElementById("bookshelfGenreFilter");
  const ui = document.createElement("div");
  ui.className = "moon-library-controls";
  ui.innerHTML = '<div class="moon-control-left"><button type="button" class="moon-control-btn" id="moonGenreBtn">Türler <span aria-hidden="true">⌄</span></button><div class="moon-genre-menu" id="moonGenreMenu" hidden><div class="moon-menu-title">Kitap türü</div><div id="moonGenreOptions"></div><button type="button" class="moon-menu-reset" id="moonGenreReset">Bütün kitaplar</button></div></div><div class="moon-control-right"><button type="button" class="moon-control-btn moon-filter-btn" id="moonFilterBtn"><span aria-hidden="true">☷</span> Filtrele</button><button type="button" class="moon-control-btn" id="moonShelfSettingsBtn" aria-label="Raf ayarları">⚙</button></div>';
  const heading = panel.querySelector(".library-heading");
  if (heading) heading.insertAdjacentElement("afterend", ui); else panel.prepend(ui);
  const modal = document.createElement("div");
  modal.className = "moon-filter-backdrop";
  modal.id = "moonFilterBackdrop";
  modal.hidden = true;
  modal.innerHTML = '<section class="moon-filter-dialog" role="dialog" aria-modal="true" aria-labelledby="moonFilterTitle"><div class="moon-filter-heading"><h3 id="moonFilterTitle">Kitapları filtrele</h3><button type="button" id="moonFilterClose" aria-label="Kapat">×</button></div><div class="moon-filter-columns"><fieldset><legend>Şuna göre sırala</legend><label><input type="radio" name="moonSort" value="title" checked> Kitap adı</label><label><input type="radio" name="moonSort" value="author"> Yazar</label><label><input type="radio" name="moonSort" value="date"> Eklenme zamanı</label><label><input type="radio" name="moonSort" value="folder"> Depolama klasörü</label></fieldset><fieldset><legend>Okuma süzgeci</legend><label><input type="checkbox" id="moonUnread" checked> Okunmamış</label><label><input type="checkbox" id="moonReading" checked> Okunan</label><label><input type="checkbox" id="moonFinished" checked> Bitirilen</label></fieldset></div><div class="moon-filter-footer"><button type="button" class="moon-filter-clear" id="moonFilterClear">Temizle</button><button type="button" class="moon-filter-apply" id="moonFilterApply">Uygula</button></div></section>';
  panel.appendChild(modal);
  const genreMenu = ui.querySelector("#moonGenreMenu");
  const genreOptions = ui.querySelector("#moonGenreOptions");
  function syncGenres() {
    if (!genreSelect || !genreOptions) return;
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
    if (card.querySelector(".moon-book-cover")) return;
    const old = card.querySelector(".book-card-cover, .book-card-cover-image");
    if (old) old.remove();
    const cover = document.createElement("div");
    cover.className = "moon-book-cover";
    cover.setAttribute("aria-hidden", "true");
    const art = document.createElement("span"); art.className = "moon-cover-art";
    cover.appendChild(art);
    card.prepend(cover);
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
    const shelves = Array.from(list.querySelectorAll(".bookshelf-shelf"));
    shelves.forEach((shelf) => {
      const visible = Array.from(shelf.querySelectorAll(".book-card")).some((card) => !card.hidden);
      shelf.hidden = !visible;
    });
    const sort = modal.querySelector('input[name="moonSort"]:checked')?.value || "title";
    const sorted = cards.slice().sort((a, b) => {
      const av = (a.querySelector(".library-item-info strong")?.textContent || "").toLocaleLowerCase("tr-TR");
      const bv = (b.querySelector(".library-item-info strong")?.textContent || "").toLocaleLowerCase("tr-TR");
      if (sort === "date") return (b.dataset.addedAt || "").localeCompare(a.dataset.addedAt || "");
      return av.localeCompare(bv, "tr");
    });
    if (sort === "title" || sort === "author" || sort === "date" || sort === "folder") {
      const ids = sorted.map((card) => card.dataset.bookId);
      try { localStorage.setItem("aiBookReaderBookOrder", JSON.stringify(ids)); } catch (_) {}
      const firstShelf = list.querySelector(".bookshelf-shelf");
      const perShelf = Math.max(1, firstShelf ? firstShelf.querySelectorAll(".book-card").length : 4);
      const fragment = document.createDocumentFragment();
      for (let offset = 0; offset < sorted.length; offset += perShelf) {
        const shelf = document.createElement("section");
        shelf.className = "bookshelf-shelf";
        sorted.slice(offset, offset + perShelf).forEach((card) => shelf.appendChild(card));
        fragment.appendChild(shelf);
      }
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
    modal.querySelector('input[name="moonSort"][value="title"]').checked = true;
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