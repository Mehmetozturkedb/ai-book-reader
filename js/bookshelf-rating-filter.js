(function () {
  "use strict";

  const panel = document.getElementById("libraryPanel");
  const list = document.getElementById("libraryList");
  if (!panel || !list || panel.dataset.ratingFilterReady === "true") return;
  panel.dataset.ratingFilterReady = "true";

  const menu = document.getElementById("moonGenreMenu");
  const options = document.getElementById("moonGenreOptions");
  const details = document.getElementById("moonFolderDetails");
  const categoryLabel = document.getElementById("moonCategoryLabel");
  if (!menu || !options || !details) return;

  let activeStars = null;

  function readRatings() {
    try {
      const value = JSON.parse(localStorage.getItem("aiBookReaderRatings") || "{}");
      return value && typeof value === "object" ? value : {};
    } catch (_) {
      return {};
    }
  }

  function cards() {
    return Array.from(list.querySelectorAll(".moon-book-card"));
  }

  function starsFor(card, ratings) {
    const saved = ratings[card.dataset.bookId] || {};
    const value = Number(saved.stars);
    return Number.isInteger(value) && value >= 1 && value <= 10 ? value : 0;
  }

  function clearFilter() {
    activeStars = null;
    delete list.dataset.ratingFilterActive;
    cards().forEach((card) => {
      delete card.dataset.ratingFilterMatch;
    });
    list.querySelectorAll(".bookshelf-shelf").forEach((shelf) => {
      delete shelf.dataset.ratingEmpty;
    });
  }

  function applyFilter(value) {
    activeStars = value;
    list.dataset.ratingFilterActive = "true";
    const ratings = readRatings();
    cards().forEach((card) => {
      card.dataset.ratingFilterMatch = String(value === null || starsFor(card, ratings) === value);
    });
    list.querySelectorAll(".bookshelf-shelf").forEach((shelf) => {
      const hasMatch = Array.from(shelf.querySelectorAll(".moon-book-card"))
        .some((card) => value === null || starsFor(card, ratings) === value);
      shelf.dataset.ratingEmpty = String(!hasMatch);
    });
  }

  function renderRatingOptions() {
    const ratings = readRatings();
    const counts = new Map();
    for (let score = 1; score <= 10; score += 1) counts.set(score, 0);
    cards().forEach((card) => {
      const score = starsFor(card, ratings);
      if (score) counts.set(score, (counts.get(score) || 0) + 1);
    });

    details.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = "Derecelendirmeler";
    const hint = document.createElement("span");
    hint.textContent = "Yıldız puanına göre kitapları süzün.";
    details.append(heading, hint);

    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.className = "moon-rating-choice";
    allButton.textContent = "Tüm derecelendirmeler · " + cards().length + " kitap";
    allButton.addEventListener("click", () => {
      clearFilter();
      if (categoryLabel) categoryLabel.textContent = "Derecelendirmeler";
      menu.hidden = true;
    });
    details.appendChild(allButton);

    for (let score = 10; score >= 1; score -= 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "moon-rating-choice";
      button.dataset.ratingStars = String(score);
      button.setAttribute("aria-pressed", String(activeStars === score));
      const starText = "★".repeat(score) + "☆".repeat(10 - score);
      button.textContent = starText + " (" + score + "/10) · " + (counts.get(score) || 0) + " kitap";
      button.addEventListener("click", () => {
        applyFilter(score);
        if (categoryLabel) categoryLabel.textContent = "Derecelendirmeler · " + score + "/10";
        menu.hidden = true;
      });
      details.appendChild(button);
    }
  }

  options.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if ((button.textContent || "").trim().startsWith("Derecelendirmeler")) {
      event.stopImmediatePropagation();
      renderRatingOptions();
      return;
    }
    if (activeStars !== null) clearFilter();
  }, true);

  document.addEventListener("change", (event) => {
    if (event.target && event.target.matches(".book-rating-stars")) {
      if (menu && !menu.hidden) renderRatingOptions();
      if (activeStars !== null) applyFilter(activeStars);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "aiBookReaderRatings") {
      if (menu && !menu.hidden) renderRatingOptions();
      if (activeStars !== null) applyFilter(activeStars);
    }
  });

  const observer = new MutationObserver(() => {
    if (activeStars !== null) applyFilter(activeStars);
  });
  observer.observe(list, { childList: true, subtree: true });
})();
