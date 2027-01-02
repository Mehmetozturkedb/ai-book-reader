(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { book: null, flat: null, bookId: null, chapterIndex: 0, paragraphIndex: 0, isPlaying: false, completed: false, view: "player", sleepTimer: null, engine: null, wakeLock: null, nativeQueueActive: false, elapsedMs: 0, elapsedStartedAt: 0, elapsedTimer: null, sentenceOffset: 0, searchResults: [], activeSearchIndex: -1, searchQuery: "", libraryHistoryOpen: false };
  const el = {
    status: $("statusText"), file: $("fileInput"), title: $("bookTitle"), meta: $("bookMeta"),
    initials: $("coverInitials"), play: $("playBtn"), seek: $("seekRange"), current: $("currentPosLabel"),
    percent: $("percentLabel"), time: $("readingTimeLabel"), reader: $("readerContent"), chapter: $("chapterSelect"),
    searchInput: $("bookSearchInput"), searchPrev: $("bookSearchPrev"), searchNext: $("bookSearchNext"), searchStatus: $("bookSearchStatus"),
    voice: $("voiceSelect"), rate: $("rateSelect"), sleep: $("sleepSelect"),
    player: $("playerView"), readerView: $("readerView"), settings: $("settingsDrawer"), library: $("libraryPanel"), libraryList: $("libraryList")
  };
  function status(message, error) {
    if (!el.status) return;
    el.status.textContent = message;
    el.status.style.color = error ? "#f87171" : "";
  }
  function flatParagraphs() {
    if (!state.book) return [];
    if (!state.flat) state.flat = state.book.chapters.flatMap((chapter, ci) => chapter.paragraphs.map((text, pi) => ({ ci, pi, text })));
    return state.flat;
  }
  function position() {
    if (!state.book) return 0;
    let n = state.paragraphIndex;
    for (let i = 0; i < state.chapterIndex; i++) n += state.book.chapters[i].paragraphs.length;
    return n;
  }
  function currentChapter() { return state.book && state.book.chapters[state.chapterIndex]; }
  function currentText() { const c = currentChapter(); return c && c.paragraphs[state.paragraphIndex]; }
  const buttonLabels = {
    fileOpenBtn: ["Dosya Aç", "＋", "Dosya Aç"],
    toggleViewBtn: ["Metin Modu", "▤", "Metin Modu"],
    toggleSettingsBtn: ["Ayarlar", "⚙", "Ayarlar"],
    toggleLibraryBtn: ["Kitaplığım", "▣", "Kitaplığım"],
    closeLibraryBtn: ["Kapat", "×", "Kapat"],
    closeSettingsBtn: ["Kapat", "×", "Kapat"],
    prevBtn: ["Önceki Bölüm", "⏮", "Önceki Bölüm"],
    rewBtn: ["Geri Paragraf", "⏪", "Geri Paragraf"],
    fwdBtn: ["İleri Paragraf", "⏩", "İleri Paragraf"],
    nextBtn: ["Sonraki Bölüm", "⏭", "Sonraki Bölüm"],
    playBtn: ["Oynat", "▶", "Oynat"],
    bookSearchPrev: ["Önceki sonuç", "↑", "Önceki sonuç"],
    bookSearchNext: ["Sonraki sonuç", "↓", "Sonraki sonuç"],
    clearReaderPaperImage: ["Görseli kaldır", "⌫", "Görseli kaldır"],
    chapterListBtn: ["Bölüm listesi", "☷", "Bölüm listesi"]
  };
  function applyButtonDisplay() {
    const mode = $("buttonDisplaySelect") && $("buttonDisplaySelect").value || "both";
    document.body.dataset.buttonDisplay = mode;
    Object.entries(buttonLabels).forEach(([id, values]) => {
      const node = $(id);
      if (!node) return;
      const label = id === "playBtn" && state.isPlaying ? "Duraklat" : values[0];
      const icon = id === "playBtn" && state.isPlaying ? "Ⅱ" : values[1];
      node.textContent = mode === "icon" ? icon : mode === "text" ? (id === "playBtn" && state.isPlaying ? "Duraklat" : values[2]) : icon + " " + label;
      node.setAttribute("aria-label", label);
      node.title = label;
    });
  }
  function updateButton() { applyButtonDisplay(); }
  async function requestScreenWakeLock() {
    if (!("wakeLock" in navigator) || document.visibilityState !== "visible" || !state.isPlaying) return;
    try {
      if (state.wakeLock && !state.wakeLock.released) return;
      const lock = await navigator.wakeLock.request("screen");
      if (!state.isPlaying || document.visibilityState !== "visible") {
        await lock.release();
        return;
      }
      state.wakeLock = lock;
      lock.addEventListener("release", () => {
        if (state.wakeLock === lock) state.wakeLock = null;
      });
    } catch (error) {
      // Wake Lock is an optional battery-saving enhancement; speech must still work without it.
      state.wakeLock = null;
      console.info("Screen Wake Lock is unavailable:", error);
    }
  }
  function releaseScreenWakeLock() {
    const lock = state.wakeLock;
    state.wakeLock = null;
    if (lock && !lock.released) lock.release().catch(() => {});
  }
  function stop() {
    state.nativeQueueActive = false;
    if (state.engine) state.engine.stop();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    state.isPlaying = false;
    pauseElapsedClock();
    releaseScreenWakeLock();
    updateButton();
  }
  function formatClock(seconds) {
    const value = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);
    const secs = value % 60;
    return hours ? String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") + ":" + String(secs).padStart(2, "0") : String(minutes).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }
  function wordCount(value) { return (String(value || "").match(/\S+/g) || []).length; }
  function updateReadingTime() {
    if (!el.time) return;
    const elapsed = state.elapsedMs + (state.isPlaying && state.elapsedStartedAt ? Date.now() - state.elapsedStartedAt : 0);
    const all = flatParagraphs();
    let remainingWords = 0;
    if (state.book && all.length) {
      const pos = Math.min(position(), all.length - 1);
      const current = all[pos];
      if (current) remainingWords += wordCount(current.text.slice(Math.max(0, state.sentenceOffset)));
      for (let i = pos + 1; i < all.length; i++) remainingWords += wordCount(all[i].text);
    }
    const rate = Number(el.rate && el.rate.value) || 1;
    const remainingSeconds = remainingWords / (150 * rate) * 60;
    el.time.textContent = "Geçen " + formatClock(elapsed / 1000) + " · Kalan ~" + formatClock(remainingSeconds);
  }
  function startElapsedClock() {
    if (!state.elapsedStartedAt) state.elapsedStartedAt = Date.now();
    if (!state.elapsedTimer) state.elapsedTimer = setInterval(updateReadingTime, 1000);
    updateReadingTime();
  }
  function pauseElapsedClock() {
    if (state.elapsedStartedAt) state.elapsedMs += Date.now() - state.elapsedStartedAt;
    state.elapsedStartedAt = 0;
    if (state.elapsedTimer) { clearInterval(state.elapsedTimer); state.elapsedTimer = null; }
    updateReadingTime();
  }
  function updateProgress() {
    const all = flatParagraphs(), total = all.length, pos = state.completed ? total : position();
    if (el.seek) { el.seek.max = String(Math.max(0, total - 1)); el.seek.value = String(total ? Math.min(pos, total - 1) : 0); }
    if (el.current) el.current.textContent = total ? pos + " / " + total + " paragraf" : "0 / 0";
    if (el.percent) el.percent.textContent = "%" + (total ? Math.round((pos / total) * 100) : 0);
  }
  function sentenceParts(text) {
    const parts = [];
    const pattern = /[^.!?…]+[.!?…]+["'’”»)]*|[^.!?…]+$/g;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[0]) parts.push({ text: match[0], start: match.index, end: match.index + match[0].length });
    }
    if (!parts.length && text) parts.push({ text, start: 0, end: text.length });
    return parts;
  }
  function updateSentenceHighlight(ci, pi, charOffset) {
    if (!state.book || !state.book.chapters[ci]) return;
    const chapterChanged = ci !== state.chapterIndex;
    state.chapterIndex = ci;
    state.paragraphIndex = pi;
    state.sentenceOffset = Math.max(0, Number(charOffset) || 0);
    if (el.chapter) el.chapter.value = String(ci);
    updateChapterListActive();
    if (chapterChanged) renderChapter();
    const paragraph = el.reader && el.reader.querySelectorAll("p")[pi];
    if (paragraph) {
      paragraph.querySelectorAll(".active-sentence").forEach((node) => node.classList.remove("active-sentence"));
      const spans = paragraph.querySelectorAll("[data-sentence-start]");
      let selected = null;
      spans.forEach((span) => {
        const start = Number(span.dataset.sentenceStart);
        const end = Number(span.dataset.sentenceEnd);
        if (state.sentenceOffset >= start && state.sentenceOffset < end && !selected) selected = span;
      });
      if (!selected && spans.length) selected = spans[spans.length - 1];
      if (selected) selected.classList.add("active-sentence");
    }
    updateProgress();
    updateReadingTime();
  }
  function updateBookSearch() {
    state.searchQuery = el.searchInput ? el.searchInput.value.trim() : "";
    state.searchResults = state.book && state.searchQuery && window.BookSearch
      ? window.BookSearch.findMatches(state.book.chapters, state.searchQuery)
      : [];
    state.activeSearchIndex = state.searchResults.length ? Math.min(Math.max(state.activeSearchIndex, 0), state.searchResults.length - 1) : -1;
    if (el.searchStatus) {
      el.searchStatus.textContent = state.searchQuery
        ? (state.searchResults.length ? (state.searchResults.length + " sonuç") : "Sonuç bulunamadı")
        : "Kitapta ara";
    }
    if (el.searchPrev) el.searchPrev.disabled = state.searchResults.length < 2;
    if (el.searchNext) el.searchNext.disabled = state.searchResults.length < 2;
    if (el.reader && state.book) renderChapter();
  }
  function goToSearchResult(direction) {
    if (!state.searchResults.length) return;
    const total = state.searchResults.length;
    state.activeSearchIndex = (state.activeSearchIndex + direction + total) % total;
    const result = state.searchResults[state.activeSearchIndex];
    setPosition(result.ci, result.pi);
    const marks = el.reader ? el.reader.querySelectorAll(".search-match-active") : [];
    if (marks.length) marks[0].scrollIntoView({ block: "center", behavior: "smooth" });
    if (el.searchStatus) el.searchStatus.textContent = (state.activeSearchIndex + 1) + " / " + total;
  }
  function appendSearchMarks(span, part, ci, pi) {
    const query = state.searchQuery;
    if (!query || !window.BookSearch) { span.textContent = part.text; return; }
    const lowerText = part.text.toLocaleLowerCase("tr-TR");
    const lowerQuery = query.toLocaleLowerCase("tr-TR");
    let cursor = 0;
    let match = lowerText.indexOf(lowerQuery);
    if (match < 0) { span.textContent = part.text; return; }
    while (match >= 0) {
      if (match > cursor) span.appendChild(document.createTextNode(part.text.slice(cursor, match)));
      const mark = document.createElement("mark");
      mark.className = "search-match";
      if (state.searchResults.some((item, index) => item.ci === ci && item.pi === pi && item.offset === part.start + match && index === state.activeSearchIndex)) {
        mark.classList.add("search-match-active");
      }
      mark.textContent = part.text.slice(match, match + query.length);
      span.appendChild(mark);
      cursor = match + query.length;
      match = lowerText.indexOf(lowerQuery, cursor);
    }
    if (cursor < part.text.length) span.appendChild(document.createTextNode(part.text.slice(cursor)));
  }
  function renderChapter() {
    const chapter = currentChapter();
    if (!chapter || !el.reader) return;
    const fragment = document.createDocumentFragment();
    chapter.paragraphs.forEach((text, index) => {
      const p = document.createElement("p");
      sentenceParts(text).forEach((part) => {
        const span = document.createElement("span");
        appendSearchMarks(span, part, state.chapterIndex, index);
        span.dataset.sentenceStart = String(part.start);
        span.dataset.sentenceEnd = String(part.end);
        if (index === state.paragraphIndex && state.sentenceOffset >= part.start && state.sentenceOffset < part.end) span.classList.add("active-sentence");
        p.appendChild(span);
      });
      if (index === state.paragraphIndex) p.classList.add("active-para");
      p.addEventListener("click", () => { stop(); state.paragraphIndex = index; state.sentenceOffset = 0; renderChapter(); updateProgress(); updateReadingTime(); saveProgress(); });
      fragment.appendChild(p);
    });
    el.reader.replaceChildren(fragment);
    const active = el.reader.querySelector(".active-para");
    if (active) active.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function renderChapterSelect() {
    if (!el.chapter || !state.book) return;
    el.chapter.replaceChildren();
    state.book.chapters.forEach((chapter, i) => {
      const option = document.createElement("option");
      option.value = String(i);
      option.textContent = chapter.title || ("Bölüm " + (i + 1));
      el.chapter.appendChild(option);
    });
    el.chapter.value = String(state.chapterIndex);
  }
  function updateChapterListActive() {
    const list = $("chapterList");
    if (!list) return;
    list.querySelectorAll("[data-chapter-index]").forEach((button) => {
      const active = Number(button.dataset.chapterIndex) === state.chapterIndex;
      button.classList.toggle("active", active);
      button.setAttribute("aria-current", active ? "true" : "false");
    });
  }
  function renderChapterList() {
    const list = $("chapterList");
    if (!list) return;
    list.replaceChildren();
    if (!state.book) {
      const empty = document.createElement("p");
      empty.className = "placeholder";
      empty.textContent = "Önce bir kitap açın.";
      list.appendChild(empty);
      return;
    }
    state.book.chapters.forEach((chapter, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "chapter-list-item";
      item.dataset.chapterIndex = String(index);
      item.setAttribute("aria-current", index === state.chapterIndex ? "true" : "false");
      const title = document.createElement("strong");
      title.textContent = chapter.title || ("Bölüm " + (index + 1));
      const detail = document.createElement("span");
      detail.textContent = chapter.paragraphs.length + " paragraf";
      item.append(title, detail);
      if (index === state.chapterIndex) item.classList.add("active");
      item.addEventListener("click", () => {
        stop();
        setPosition(index, 0);
        openChapterList(false);
        showView("reader");
      });
      list.appendChild(item);
    });
  }
  function openChapterList(open) {
    const panel = $("chapterListPanel");
    const button = $("chapterListBtn");
    if (!panel) return;
    const wasOpen = !panel.hidden;
    if (open && !wasOpen) pushNavigationState();
    if (!open && wasOpen && history.state && history.state.aiBookReaderNavigation) { history.back(); return; }
    panel.hidden = !open;
    if (button) button.setAttribute("aria-expanded", String(Boolean(open)));
    if (open) renderChapterList();
  }
  function saveProgress() {
    if (!state.bookId || !window.BookLibrary) return;
    window.BookLibrary.updateProgress(state.bookId, state.chapterIndex, state.paragraphIndex, state.completed).catch((error) => { console.warn(error); status("Okuma konumu kaydedilemedi", true); });
  }
  function setPosition(ci, pi, completed) {
    if (!state.book || !state.book.chapters[ci]) return;
    state.chapterIndex = ci;
    state.paragraphIndex = Math.max(0, Math.min(pi, state.book.chapters[ci].paragraphs.length - 1));
    state.sentenceOffset = 0;
    state.completed = Boolean(completed);
    if (el.chapter) el.chapter.value = String(ci);
    updateChapterListActive();
    renderChapter();
    updateProgress();
    updateReadingTime();
    saveProgress();
  }
  async function refreshBookmarks() {
    const list = $("bookmarkList");
    if (!list) return;
    list.replaceChildren();
    if (!state.bookId || !window.Bookmarks) return;
    try {
      const items = await window.Bookmarks.list(state.bookId);
      items.forEach((item) => {
        const chip = document.createElement("span");
        chip.className = "bookmark-chip";
        const colors = {red:"#ef4444",blue:"#3b82f6",green:"#22c55e",yellow:"#eab308",purple:"#a855f7"};
        chip.style.setProperty("--bookmark-color", colors[item.color] || colors.red);
        const go = document.createElement("button");
        go.type = "button";
        go.className = "bookmark-go";
        const ribbon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        ribbon.setAttribute("viewBox", "0 0 24 24");
        ribbon.setAttribute("class", "bookmark-ribbon-icon");
        ribbon.setAttribute("aria-hidden", "true");
        ribbon.innerHTML = '<path d="M7 3.75h10a1 1 0 0 1 1 1V21l-6-4-6 4V4.75a1 1 0 0 1 1-1Z" fill="#3185e8" stroke="#2168c4" stroke-width="1.1" stroke-linejoin="round"/>';
        const label = document.createElement("span");
        label.textContent = item.label;
        go.append(ribbon, label);
        go.addEventListener("click", () => { stop(); setPosition(item.chapterIndex, item.paragraphIndex); showView("reader"); });
        const del = document.createElement("button");
        del.type = "button"; del.textContent = "×"; del.setAttribute("aria-label", "Yer imini sil");
        del.addEventListener("click", async () => { await window.Bookmarks.remove(item.id); refreshBookmarks(); });
        chip.append(go, del); list.appendChild(chip);
      });
    } catch (error) { status("Yer imleri yüklenemedi", true); }
  }
  async function addCurrentBookmark() {
    if (!state.bookId || !state.book || !window.Bookmarks) { status("Önce bir kitap açın", true); return; }
    const color = $("bookmarkColor") ? $("bookmarkColor").value : "red";
    const chapter = currentChapter();
    try {
      await window.Bookmarks.save({
        bookId: state.bookId, chapterIndex: state.chapterIndex, paragraphIndex: state.paragraphIndex,
        color, label: (chapter && chapter.title ? chapter.title : "Bölüm " + (state.chapterIndex + 1)) + " · Paragraf " + (state.paragraphIndex + 1)
      });
      await refreshBookmarks(); status("Renkli yer imi kaydedildi");
    } catch (error) { status(error.message || "Yer imi kaydedilemedi", true); }
  }
  function renderBook() {
    if (!state.book) return;
    if (el.title) el.title.textContent = state.book.title;
    if (el.meta) el.meta.textContent = state.book.chapters.length + " bölüm · " + flatParagraphs().length + " paragraf";
    if (el.initials) el.initials.textContent = state.book.title.trim().slice(0, 2).toLocaleUpperCase("tr-TR") || "AI";
    renderChapterSelect(); renderChapter(); updateProgress();
    status("Kitap hazır");
  }
  function moveParagraph(delta) {
    if (!state.book) return;
    stop();
    const all = flatParagraphs(), target = all[Math.max(0, Math.min(all.length - 1, position() + delta))];
    if (target) setPosition(target.ci, target.pi);
  }
  function speakCurrent() {
    const text = currentText();
    if (!state.engine) {
      status("Ses motoru yüklenemedi. Uygulamayı yeniden açıp tekrar deneyin.", true);
      return;
    }
    if (!text || !String(text).trim()) {
      status("Bu konumda okunacak metin bulunamadı. Kitabı yeniden açmayı deneyin.", true);
      return;
    }
    state.completed = false;
    state.engine.rate = Number(el.rate && el.rate.value) || 1;
    state.engine.voiceURI = el.voice ? el.voice.value : "";
    state.isPlaying = true; startElapsedClock(); requestScreenWakeLock(); updateButton(); renderChapter(); updateProgress();
    if (state.engine.native && !state.nativeQueueActive) {
      const startPosition = position();
      const queueItems = [];
      const encoder = new TextEncoder();
      const splitUtf8 = (value, limit) => {
        const chunks = [];
        let chunk = "";
        let chunkBytes = 0;
        for (const character of value) {
          const characterBytes = encoder.encode(character).length;
          if (chunk && chunkBytes + characterBytes > limit) {
            chunks.push(chunk);
            chunk = "";
            chunkBytes = 0;
          }
          chunk += character;
          chunkBytes += characterBytes;
        }
        if (chunk) chunks.push(chunk);
        return chunks;
      };
      flatParagraphs().slice(startPosition).forEach((item) => {
        const value = String(item.text || "");
        let chunkOffset = 0;
        splitUtf8(value, 32 * 1024).forEach((part) => {
          queueItems.push({ ci: item.ci, pi: item.pi, text: part, offset: chunkOffset });
          chunkOffset += part.length;
        });
      });
      if (!queueItems.length) {
        state.isPlaying = false;
        pauseElapsedClock();
        releaseScreenWakeLock();
        updateButton();
        status("Okunacak metin kuyruğu boş. Kitabı yeniden açmayı deneyin.", true);
        return;
      }
      state.nativeQueueActive = true;
      state.engine.speakQueue(queueItems.map((item) => item.text), (completedCount) => {
        if (!state.isPlaying || completedCount < 1) return;
        const item = queueItems[Math.min(completedCount - 1, queueItems.length - 1)];
        if (!item) return;
        state.chapterIndex = item.ci;
        state.paragraphIndex = item.pi;
        state.sentenceOffset = 0;
        if (el.chapter) el.chapter.value = String(item.ci);
        renderChapter(); updateProgress(); updateReadingTime(); saveProgress();
      }, () => {
        state.nativeQueueActive = false;
        state.isPlaying = false;
        pauseElapsedClock();
        state.completed = true;
        releaseScreenWakeLock(); updateButton(); updateProgress(); saveProgress(); status("Kitap tamamlandı");
      }, (completedCount, start, end) => {
        const item = queueItems[Math.min(Number(completedCount) || 0, queueItems.length - 1)];
        if (item) updateSentenceHighlight(item.ci, item.pi, item.offset + start);
      }).catch((error) => {
        state.nativeQueueActive = false;
        state.isPlaying = false;
        releaseScreenWakeLock(); updateButton(); status(error.message || "Yerel sesli okuma başlatılamadı", true);
      });
      return;
    }
    state.engine.speakParagraph(text, () => {
      if (!state.isPlaying) return;
      const next = flatParagraphs()[position() + 1];
      if (next) {
        state.chapterIndex = next.ci; state.paragraphIndex = next.pi; state.sentenceOffset = 0;
        if (el.chapter) el.chapter.value = String(next.ci);
        renderChapter(); updateProgress(); updateReadingTime(); saveProgress(); speakCurrent();
      } else {
        state.isPlaying = false; pauseElapsedClock(); state.completed = true; releaseScreenWakeLock(); updateButton(); updateProgress(); saveProgress(); status("Kitap tamamlandı");
      }
    });
  }
  function togglePlayback() {
    if (!state.book) { status("Önce bir kitap dosyası açın", true); return; }
    const synth = window.speechSynthesis;
    if (state.isPlaying) {
      if (state.engine) state.engine.pause();
      else if (synth && synth.speaking) synth.pause();
      state.isPlaying = false; pauseElapsedClock(); releaseScreenWakeLock(); updateButton(); status("Duraklatıldı"); return;
    }
    if (state.engine && state.engine.isPaused) {
      state.engine.resume(); state.isPlaying = true; startElapsedClock(); requestScreenWakeLock(); updateButton(); status("Okunuyor"); return;
    }
    if (synth && synth.paused && synth.speaking) {
      synth.resume(); state.isPlaying = true; startElapsedClock(); requestScreenWakeLock(); updateButton(); status("Okunuyor"); return;
    }
    speakCurrent();
    if (state.isPlaying) status("Okunuyor");
  }
  function populateVoices() {
    if (!el.voice || !state.engine) return;
    const selected = el.voice.value, voices = state.engine.getVoices();
    el.voice.replaceChildren();
    const automatic = document.createElement("option");
    automatic.value = ""; automatic.textContent = "Türkçe otomatik / Varsayılan"; el.voice.appendChild(automatic);
    voices.forEach((voice) => {
      const option = document.createElement("option");
      option.value = voice.voiceURI; option.textContent = voice.name + " (" + voice.lang + ")";
      el.voice.appendChild(option);
    });
    if (voices.some((v) => v.voiceURI === selected)) el.voice.value = selected;
    else {
      const tr = voices.find((v) => /^tr([_-]|$)/i.test(v.lang));
      if (tr) el.voice.value = tr.voiceURI;
    }
  }
  let navigationReady = false;
  let restoringNavigation = false;
  function showView(view) {
    if (navigationReady && !restoringNavigation && state.view !== view) pushNavigationState();
    state.view = view;
    document.body.classList.toggle("immersive-reader", view === "reader" && Boolean(state.book));
    if (el.player) el.player.classList.toggle("active", view === "player");
    if (el.readerView) el.readerView.classList.toggle("active", view === "reader");
    const button = $("toggleViewBtn");
    if (button) button.textContent = view === "reader" ? "Ses Modu" : "Metin Modu";
  }
  function currentNavigationState() {
    const current = history.state && typeof history.state === "object" ? history.state : {};
    return {
      ...current,
      aiBookReaderNavigation: true,
      view: state.view,
      settingsOpen: Boolean(el.settings && el.settings.classList.contains("open")),
      chapterListOpen: Boolean($("chapterListPanel") && !$("chapterListPanel").hidden),
      libraryOpen: Boolean(el.library && !el.library.hidden)
    };
  }
  function pushNavigationState() {
    try { history.pushState(currentNavigationState(), "", location.href); }
    catch (error) { console.warn("Geri gezinme durumu oluşturulamadı:", error); }
  }
  function initializeNavigationState() {
    try {
      const current = history.state && typeof history.state === "object" ? history.state : {};
      if (!current.aiBookReaderNavigation) history.replaceState({ ...current, ...currentNavigationState() }, "", location.href);
      navigationReady = true;
    } catch (error) { console.warn("Geri gezinme başlatılamadı:", error); }
  }
  function restoreNavigationState(nav) {
    const target = nav && nav.aiBookReaderNavigation ? nav : { view: "player", settingsOpen: false, chapterListOpen: false, libraryOpen: false };
    restoringNavigation = true;
    showView(state.book && !target.libraryOpen ? "reader" : (target.view === "reader" ? "reader" : "player"));
    restoringNavigation = false;
    if (el.settings) {
      el.settings.classList.toggle("open", Boolean(target.settingsOpen));
      el.settings.setAttribute("aria-hidden", String(!target.settingsOpen));
    }
    const chapterPanel = $("chapterListPanel");
    if (chapterPanel) {
      chapterPanel.hidden = !target.chapterListOpen;
      const chapterButton = $("chapterListBtn");
      if (chapterButton) chapterButton.setAttribute("aria-expanded", String(Boolean(target.chapterListOpen)));
      if (target.chapterListOpen) renderChapterList();
    }
    if (el.library) el.library.hidden = !target.libraryOpen;
    state.libraryHistoryOpen = Boolean(target.libraryOpen);
  }
  function navigateBack() {
    if (history.state && history.state.aiBookReaderNavigation) history.back();
    else if (el.library && !el.library.hidden) closeLibraryPanel();
    else if (el.settings && el.settings.classList.contains("open")) openSettings(false);
    else if ($("chapterListPanel") && !$("chapterListPanel").hidden) openChapterList(false);
    else if (state.view === "reader") showView("player");
    else if (window.Capacitor && window.Capacitor.App && window.Capacitor.App.exitApp) window.Capacitor.App.exitApp();
  }
  function openLibraryPanel() {
    if (!el.library) return;
    if (!state.libraryHistoryOpen) {
      pushNavigationState();
      state.libraryHistoryOpen = true;
    }
    el.library.hidden = false;
    refreshLibrary();
  }
  function closeLibraryPanel() {
    if (state.libraryHistoryOpen) {
      history.back();
      return;
    }
    if (el.library) el.library.hidden = true;
    showView("player");
  }
  window.addEventListener("popstate", (event) => {
    restoreNavigationState(event.state);
  });
  function openSettings(open) {
    if (!el.settings) return;
    const wasOpen = el.settings.classList.contains("open");
    if (open && !wasOpen) pushNavigationState();
    if (!open && wasOpen && history.state && history.state.aiBookReaderNavigation) { history.back(); return; }
    el.settings.classList.toggle("open", open);
    el.settings.setAttribute("aria-hidden", String(!open));
  }
  function saveSettings() {
    const get = (id) => $(id);
    const data = {
      theme: get("themeSelect") ? get("themeSelect").value : "theme-amoled",
      accent: get("accentInput") ? get("accentInput").value : "#e11d48",
      fontSize: get("fontSizeRange") ? Number(get("fontSizeRange").value) : 19,
      fontFamily: get("fontFamilySelect") ? get("fontFamilySelect").value : "serif",
      blur: get("blurToggle") ? get("blurToggle").checked : true,
      waveform: get("waveformToggle") ? get("waveformToggle").checked : true,
      buttonDisplay: get("buttonDisplaySelect") ? get("buttonDisplaySelect").value : "both"
    };
    try { localStorage.setItem("aiBookReaderSettings", JSON.stringify(data)); } catch (e) { console.warn(e); }
  }
  function applySettings() {
    const theme = $("themeSelect"), accent = $("accentInput"), size = $("fontSizeRange");
    const family = $("fontFamilySelect"), blur = $("blurToggle"), wave = $("waveformToggle"), buttonDisplay = $("buttonDisplaySelect");
    if (theme) {
      document.body.classList.remove("theme-amoled", "theme-slate", "theme-sepia", "theme-light", "theme-ocean", "theme-forest", "theme-rose", "theme-paper");
      document.body.classList.add(theme.value);
    }
    if (accent) document.documentElement.style.setProperty("--accent", accent.value);
    if (size) document.documentElement.style.setProperty("--reader-size", size.value + "px");
    if (family) {
      const fonts = {
        "sans-serif": "sans-serif",
        serif: 'Georgia, "Times New Roman", serif',
        monospace: "monospace",
        "arial-file": 'Arial, "Liberation Sans", sans-serif',
        "calluna-file": 'Calluna, Georgia, serif',
        "times-new-roman-file": '"Times New Roman", Times, serif',
        "vollkorn-file": 'Vollkorn, Georgia, serif',
        "kisi-file": 'KISI, serif',
        "literata-file": 'Literata, Georgia, serif',
        "times-file": '"Times", "Times New Roman", serif',
        "olivetti-file": '"Olivetti Lettera 22", monospace',
        "android-clock-file": '"Android Clock", sans-serif',
        "carrois-file": '"Carrois Gothic SC", sans-serif',
        "coming-soon-file": '"Coming Soon", cursive',
        "cutive-mono-file": '"Cutive Mono", monospace',
        "dancing-script-bold-file": '"Dancing Script", cursive',
        "dancing-script-file": '"Dancing Script", cursive',
        "droid-sans-bold-file": '"Droid Sans", sans-serif',
        "droid-sans-file": '"Droid Sans", sans-serif',
        "droid-sans-chinese-file": '"Droid Sans Chinese", sans-serif',
        "droid-sans-mono-file": '"Droid Sans Mono", monospace',
        "harmony-italic-file": '"HarmonyOS", sans-serif',
        "harmony-file": '"HarmonyOS", sans-serif',
        "harmony-condensed-italic-file": '"HarmonyOS Condensed", sans-serif',
        "harmony-condensed-file": '"HarmonyOS Condensed", sans-serif',
        "harmony-hans-file": '"HarmonyOS Hans", sans-serif',
        "harmony-hant-file": '"HarmonyOS Hant", sans-serif',
        "harmony-naskh-arabic-file": '"HarmonyOS Naskh Arabic", serif',
        "harmony-naskh-arabic-ui-file": '"HarmonyOS Naskh Arabic UI", serif',
        "hw-font-file": '"HwFont", sans-serif',
        // Preserve previously saved values from earlier versions.
        arial: 'Arial, "Liberation Sans", sans-serif',
        roboto: 'Roboto, "Arial", sans-serif',
        "open-sans": '"Open Sans", "Arial", sans-serif',
        lato: 'Lato, "Arial", sans-serif',
        verdana: 'Verdana, Geneva, sans-serif',
        georgia: 'Georgia, "Times New Roman", serif',
        "times-new-roman": '"Times New Roman", Times, serif',
        merriweather: 'Merriweather, Georgia, serif',
        lora: 'Lora, Georgia, serif',
        "noto-sans": '"Noto Sans", Roboto, sans-serif',
        sans: "system-ui, sans-serif",
        mono: "ui-monospace, monospace"
      };
      const customFamily = family.value.startsWith("custom-font-");
      document.documentElement.style.setProperty("--reader-font", customFamily ? '"UserAddedFont", sans-serif' : (fonts[family.value] || fonts.serif));
    }
    if (blur) document.body.classList.toggle("blur-on", blur.checked);
    if (wave) document.body.classList.toggle("no-waveform", !wave.checked);
    if (buttonDisplay) applyButtonDisplay();
    saveSettings();
  }
  function loadSettings() {
    try {
      const data = JSON.parse(localStorage.getItem("aiBookReaderSettings") || "{}");
      if (data.theme) { document.body.classList.remove("theme-amoled", "theme-slate", "theme-sepia", "theme-light", "theme-ocean", "theme-forest", "theme-rose", "theme-paper"); document.body.classList.add(data.theme); if ($("themeSelect")) $("themeSelect").value = data.theme; }
      if (data.accent && /^#[0-9a-f]{6}$/i.test(data.accent)) { document.documentElement.style.setProperty("--accent", data.accent); if ($("accentInput")) $("accentInput").value = data.accent; }
      if (data.fontSize) { document.documentElement.style.setProperty("--reader-size", data.fontSize + "px"); if ($("fontSizeRange")) $("fontSizeRange").value = String(data.fontSize); }
      if (data.fontFamily && $("fontFamilySelect")) $("fontFamilySelect").value = data.fontFamily;
      if (["both", "icon", "text"].includes(data.buttonDisplay) && $("buttonDisplaySelect")) $("buttonDisplaySelect").value = data.buttonDisplay;
      if (data.blur === false) document.body.classList.remove("blur-on");
      if (data.waveform === false) document.body.classList.add("no-waveform");
      if ($("blurToggle")) $("blurToggle").checked = data.blur !== false;
      if ($("waveformToggle")) $("waveformToggle").checked = data.waveform !== false;
      applySettings();
    } catch (e) { console.warn("Ayarlar yüklenemedi", e); }
  }
  function setSleepTimer(minutes) {
    if (state.sleepTimer) clearTimeout(state.sleepTimer);
    state.sleepTimer = null;
    if (minutes > 0) {
      state.sleepTimer = setTimeout(() => {
        stop(); status("Uyku zamanlayıcısı: okuma durduruldu");
        if (el.sleep) el.sleep.value = "0";
      }, minutes * 60000);
      status("Uyku zamanlayıcısı: " + minutes + " dakika");
    }
  }
  function makeBookId() {
    return window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : "book-" + Date.now() + "-" + Math.random().toString(36).slice(2);
  }
  const libraryCoverUrls = [];
  const BOOK_CATEGORIES = ["Dram", "Biyografi", "Distopya", "Fantastik", "Bilim kurgu", "Tarih", "Şiir", "Gerilim", "Roman", "Felsefe", "Psikoloji", "Çocuk", "Diğer"];
  function safeText(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
  }
  function downloadBlob(blob, name) {
    if (!blob) { status("İndirilecek dosya bulunamadı", true); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name || "kitap";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  async function setBookPinned(book, pinned) {
    await window.BookLibrary.update(book.id, { pinned: Boolean(pinned), pinnedAt: pinned ? Date.now() : 0 });
    await refreshLibrary();
    status(pinned ? "Kitap rafın en üstüne sabitlendi" : "Kitap sabitlemesi kaldırıldı");
  }
  async function showBookInfo(book) {
    const record = await window.BookLibrary.get(book.id);
    if (!record) { status("Kitap bilgisi bulunamadı", true); return; }
    let modal = document.getElementById("bookInfoDialog");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "bookInfoDialog";
      modal.className = "book-info-backdrop";
      modal.innerHTML = '<section class="book-info-dialog" role="dialog" aria-modal="true" aria-labelledby="bookInfoHeading"><header><button type="button" class="book-info-back" aria-label="Geri">‹</button><h2 id="bookInfoHeading">Kitap Bilgisi</h2></header><form class="book-info-form"><div class="book-info-top"><div class="book-info-cover-wrap"><img class="book-info-cover" alt="Kitap kapağı"><span class="book-info-no-cover" hidden>Kapak yok</span></div><div class="book-info-fields"><label>Kitap adı<input name="title" type="text"></label><label>Yazar adı<input name="author" type="text"></label><label>Dizi / Seri<input name="series" type="text"></label><label>İlk baskı yılı<input name="firstPublicationYear" type="text" inputmode="numeric" maxlength="4"></label><label>Çeviri<input name="translator" type="text"></label></div></div><div class="book-info-rating"><label>Yıldız (1–10)<select name="ratingStars"><option value="0">Puanlanmadı</option></select></label><label>Puan (1–100)<input name="ratingScore" type="number" min="0" max="100" step="1"></label></div><label>Kitap hakkında / Arka kapak yazısı<textarea name="description" rows="5"></textarea></label><label>Kategori <span class="book-info-category-wrap"><select name="category"></select><span aria-hidden="true">▼</span></span></label><label>Dosya yolu<input name="filePath" type="text" readonly></label><footer><button type="button" class="book-info-cancel">İptal</button><button type="submit" class="book-info-save">Kaydet</button></footer></form></section>';
      document.getElementById("libraryPanel").appendChild(modal);
      const close = () => { modal.hidden = true; };
      modal.querySelector(".book-info-back").addEventListener("click", close);
      modal.querySelector(".book-info-cancel").addEventListener("click", close);
      modal.addEventListener("click", (event) => { if (event.target === modal) close(); });
      modal.querySelector(".book-info-form").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form).entries());
        const stars = Math.max(0, Math.min(10, Number(values.ratingStars) || 0));
        const score = Math.max(0, Math.min(100, Number(values.ratingScore) || 0));
        try {
          await window.BookLibrary.update(modal.dataset.bookId, {
            title: values.title.trim(), author: values.author.trim(), series: values.series.trim(),
            firstPublicationYear: values.firstPublicationYear.trim(),
            translator: values.translator.trim(), ratingStars: stars, ratingScore: score,
            description: values.description.trim(), category: values.category
          });
          try {
            const genres = JSON.parse(localStorage.getItem("aiBookReaderGenres") || "null") || BOOK_CATEGORIES;
            const map = JSON.parse(localStorage.getItem("aiBookReaderBookGenres") || "{}");
            map[modal.dataset.bookId] = values.category;
            localStorage.setItem("aiBookReaderBookGenres", JSON.stringify(map));
            if (!genres.includes(values.category)) localStorage.setItem("aiBookReaderGenres", JSON.stringify([...genres, values.category]));
          } catch (_) {}
          close(); await refreshLibrary(); status("Kitap bilgileri kaydedildi");
        } catch (error) { status(error.message || "Kitap bilgileri kaydedilemedi", true); }
      });
    }
    modal.dataset.bookId = record.id;
    const form = modal.querySelector(".book-info-form");
    const ratingSelect = form.elements.ratingStars;
    if (ratingSelect.options.length === 1) {
      for (let score = 1; score <= 10; score++) {
        const option = document.createElement("option"); option.value = String(score);
        option.textContent = "★".repeat(score) + "☆".repeat(10 - score) + " (" + score + "/10)";
        ratingSelect.appendChild(option);
      }
    }
    const cover = modal.querySelector(".book-info-cover");
    const noCover = modal.querySelector(".book-info-no-cover");
    if (modal._coverUrl) URL.revokeObjectURL(modal._coverUrl);
    if (record.coverBlob instanceof Blob && record.coverBlob.size) {
      modal._coverUrl = URL.createObjectURL(record.coverBlob); cover.src = modal._coverUrl;
      cover.hidden = false; noCover.hidden = true;
    } else { cover.removeAttribute("src"); cover.hidden = true; noCover.hidden = false; }
    ["title","author","series","firstPublicationYear","translator","ratingStars","ratingScore","description"].forEach((key) => {
      form.elements[key].value = record[key] == null ? (key === "title" ? record.fileName || "" : "") : record[key];
    });
    const category = form.elements.category;
    const savedCategories = (() => { try { const value = JSON.parse(localStorage.getItem("aiBookReaderGenres") || "null"); return Array.isArray(value) ? value : []; } catch (_) { return []; } })();
    const allCategories = Array.from(new Set([...BOOK_CATEGORIES, ...savedCategories, ...(record.category ? [record.category] : [])]));
    category.replaceChildren(...allCategories.map((name) => { const option = document.createElement("option"); option.value = name; option.textContent = name; return option; }));
    category.value = record.category || "Dram";
    // Browsers intentionally do not reveal an absolute local file path.
    form.elements.filePath.value = record.filePath || record.fileName || "Tarayıcı güvenliği nedeniyle tam klasör yolu okunamıyor";
    modal.hidden = false;
  }
  function coverSharePlugin() {
    return window.CoverShare || (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CoverShare);
  }
  async function openCoverSearch(book) {
    const plugin = coverSharePlugin();
    if (!plugin || !plugin.openImageSearch) {
      status("Kapak arama ve Chrome'dan görsel alma özelliği Android APK gerektirir.", true);
      return;
    }
    const record = await window.BookLibrary.get(book.id);
    const title = (record && record.title) || book.title || book.fileName || "";
    if (!title.trim()) { status("Önce kitaba bir ad verin.", true); return; }
    try {
      sessionStorage.setItem("aiBookReaderPendingCoverBookId", book.id);
      await plugin.openImageSearch({ query: title.trim() });
      status("Google Görseller açıldı. Görsele basılı tutup Paylaş → AI Book Reader seçin.");
    } catch (error) {
      sessionStorage.removeItem("aiBookReaderPendingCoverBookId");
      status(error.message || "Google Görseller açılamadı.", true);
    }
  }
  let receivingSharedCover = false;
  async function receiveSharedCover() {
    if (receivingSharedCover) return;
    const plugin = coverSharePlugin();
    if (!plugin || !plugin.getPendingImage) return;
    receivingSharedCover = true;
    try {
      const shared = await plugin.getPendingImage();
      if (!shared || !shared.dataUrl) return;
      const bookId = sessionStorage.getItem("aiBookReaderPendingCoverBookId");
      if (!bookId) { status("Görsel alındı ancak hangi kitaba ekleneceği bulunamadı.", true); return; }
      const response = await fetch(shared.dataUrl);
      const coverBlob = await response.blob();
      if (!coverBlob.type.startsWith("image/") || !coverBlob.size) throw new Error("Paylaşılan dosya geçerli bir görsel değil.");
      await window.BookLibrary.update(bookId, { coverBlob, customCover: true, coverUpdatedAt: Date.now() });
      sessionStorage.removeItem("aiBookReaderPendingCoverBookId");
      await refreshLibrary();
      status("Yeni kapak görseli kaydedildi ve rafta gösteriliyor.");
    } catch (error) {
      status(error.message || "Paylaşılan kapak kaydedilemedi.", true);
    } finally {
      receivingSharedCover = false;
    }
  }
  async function refreshLibrary() {
    if (!el.libraryList || !window.BookLibrary) return;
    try {
      if (el.library) el.library.classList.add("moon-fullscreen-library");
      el.libraryList.className = "library-list bookshelf-layout";
      libraryCoverUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
      const books = await window.BookLibrary.list();
      document.body.classList.toggle("bookshelf-empty-launch-active", books.length === 0);
      const genreFilter = $("bookshelfGenreFilter");
      const savedBookGenres = (() => {
        try { const value = JSON.parse(localStorage.getItem("aiBookReaderBookGenres") || "{}"); return value && typeof value === "object" ? value : {}; }
        catch (_) { return {}; }
      })();
      const categoryFor = (book) => window.BookShelfData.categoryFor(book, savedBookGenres);
      const categories = window.BookShelfData.categoriesFor(books, savedBookGenres);
      if (genreFilter) {
        const selected = genreFilter.value || "all";
        genreFilter.replaceChildren();
        [["all", "Tüm kitaplar"], ["read", "Okuduklarım"]].concat(categories.map((category) => [category, category])).forEach(([value, label]) => {
          const option = document.createElement("option"); option.value = value; option.textContent = label; genreFilter.appendChild(option);
        });
        genreFilter.value = Array.from(genreFilter.options).some((option) => option.value === selected) ? selected : "all";
        if (!genreFilter.dataset.refreshBound) {
          genreFilter.addEventListener("change", () => refreshLibrary());
          genreFilter.dataset.refreshBound = "true";
        }
      }
      const selectedCategory = genreFilter ? genreFilter.value : "all";
      const visibleBooks = books.filter((book) => selectedCategory === "all" ||
        (selectedCategory === "read" ? Boolean(book.completed) : categoryFor(book) === selectedCategory));
      el.libraryList.replaceChildren();
      if (!books.length) {
        const empty = document.createElement("div");
        empty.className = "bookshelf-empty-state";
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "bookshelf-empty-add";
        addButton.textContent = "Dosya ekle";
        addButton.addEventListener("click", () => {
          // The single launch action imports a complete folder, not just one book.
          // Prefer Android's native folder picker; use the browser directory picker elsewhere.
          const folderButton = $("folderImportBtn");
          const folderInput = $("folderImportInput");
          if (window.NativeFolderImport && window.NativeFolderImport.pickFolder && folderButton) {
            folderButton.click();
          } else if (folderInput) {
            folderInput.click();
          } else if (el.file) {
            el.file.click();
          }
        });
        empty.appendChild(addButton);
        el.libraryList.appendChild(empty);
        return;
      }
      if (!visibleBooks.length) {
        const empty = document.createElement("p"); empty.className = "bookshelf-empty-filter";
        empty.textContent = "Bu türde henüz kitap yok.";
        el.libraryList.appendChild(empty); return;
      }
      const renderedBooks = visibleBooks;
      const shelfNodes = Array.from({ length: Math.ceil(renderedBooks.length / 4) }, (_, shelfIndex) => {
        const shelf = document.createElement("div");
        shelf.className = "bookshelf-shelf shelf-row";
        shelf.setAttribute("role", "group");
        shelf.setAttribute("aria-label", "Kitap rafı " + (shelfIndex + 1));
        el.libraryList.appendChild(shelf);
        return shelf;
      });
      renderedBooks.forEach((book, bookIndex) => {
        const shelfIndex = Math.floor(bookIndex / 4);
        const activeShelf = shelfNodes[shelfIndex];
        const item = document.createElement("div"); item.className = "library-item book-card moon-book-card";
        const metadata = window.BookShelfData.cardMetadata(book, categoryFor(book));
        Object.entries(metadata).forEach(([key, value]) => {
          if (value !== "") item.dataset[key] = value;
        });
        if (book.coverBlob instanceof Blob && book.coverBlob.size > 0) {
          const cover = document.createElement("img"); cover.className = "book-card-cover-image moon-book-cover-image";
          cover.alt = book.title ? book.title + " kitap kapağı" : "Kitap kapağı";
          const coverUrl = URL.createObjectURL(book.coverBlob); libraryCoverUrls.push(coverUrl); cover.src = coverUrl;
          item.appendChild(cover);
        } else {
          // Older saved books and TXT/PDF files may not contain an embedded
          // cover. Give them a visible, title-based fallback instead of an
          // empty transparent rectangle that looks like a missing book.
          const fallback = document.createElement("div");
          fallback.className = "book-card-cover-empty book-card-cover-fallback";
          fallback.setAttribute("role", "img");
          fallback.setAttribute("aria-label", (book.title || book.fileName || "Kitap") + " için oluşturulmuş kapak");
          const presentation = window.BookShelfData.coverPresentation(book);
          fallback.style.setProperty("--fallback-cover-a", "hsl(" + presentation.hueA + " 38% 43%)");
          fallback.style.setProperty("--fallback-cover-b", "hsl(" + presentation.hueB + " 32% 22%)");
          const monogram = document.createElement("strong"); monogram.textContent = presentation.initials;
          const caption = document.createElement("span"); caption.textContent = presentation.title;
          fallback.append(monogram, caption);
          item.appendChild(fallback);
        }
        if (book.pinned) {
          const pinnedMarker = document.createElement("span");
          pinnedMarker.className = "book-card-pinned-marker";
          pinnedMarker.innerHTML = '<svg class="book-card-clothespin-icon" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="clothespinWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b5128"/><stop offset=".28" stop-color="#d9a568"/><stop offset=".62" stop-color="#b8793d"/><stop offset="1" stop-color="#75401f"/></linearGradient><linearGradient id="clothespinMetal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1eee7"/><stop offset=".5" stop-color="#77736d"/><stop offset="1" stop-color="#e8e2d8"/></linearGradient></defs><path d="M13 3.5c-2.2 0-3.8 1.8-3.8 4v32.8c0 2.1 1.6 3.7 3.8 3.7h5.1V3.5H13Z" fill="url(#clothespinWood)" stroke="#70401f" stroke-width="1.2"/><path d="M29.9 3.5c2.2 0 3.8 1.8 3.8 4v32.8c0 2.1-1.6 3.7-3.8 3.7h-5.1V3.5h5.1Z" fill="url(#clothespinWood)" stroke="#70401f" stroke-width="1.2"/><path d="M12 8v28M15 7v31M30 7v31M33 8v28" stroke="#f4c78e" stroke-opacity=".55" stroke-width="1"/><path d="M18.1 19.5c2.4-3.1 8.8-3.1 11.2 0 1.2 1.6 1.2 7.4 0 9-2.4 3.1-8.8 3.1-11.2 0-1.2-1.6-1.2-7.4 0-9Z" fill="none" stroke="url(#clothespinMetal)" stroke-width="2.6"/><path d="M18.2 24h11.6" stroke="#6b6a67" stroke-width="1.4" stroke-linecap="round"/><circle cx="24" cy="24" r="2.3" fill="#aaa49a" stroke="#625d55" stroke-width=".8"/></svg>';
          pinnedMarker.setAttribute("role", "img");
          pinnedMarker.setAttribute("aria-label", "Başa tutturulmuş kitap");
          pinnedMarker.title = "Başa tutturulmuş";
          item.appendChild(pinnedMarker);
        }
        const options = document.createElement("button");
        options.type = "button"; options.className = "book-card-options"; options.setAttribute("aria-label", "Kitap seçenekleri");
        options.innerHTML = '<span></span><span></span>';
        const menu = document.createElement("div"); menu.className = "book-card-options-menu"; menu.hidden = true;
        const actions = window.BookShelfCardActions.createActions(book, {
          togglePinned: () => setBookPinned(book, !book.pinned),
          showInfo: () => showBookInfo(book),
          addCover: () => openCoverSearch(book),
          sendBook: async () => {
            const record = await window.BookLibrary.get(book.id);
            const file = new File([record.blob], record.fileName || "kitap", { type: record.mimeType || record.blob.type || "application/octet-stream" });
            if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) await navigator.share({ files: [file], title: record.title || record.fileName });
            else downloadBlob(record.blob, record.fileName || "kitap");
          },
          downloadCover: async () => {
            const record = await window.BookLibrary.get(book.id);
            if (!record || !record.coverBlob) { status("Bu kitap için kayıtlı kapak görseli yok", true); return; }
            downloadBlob(record.coverBlob, (record.title || "kitap") + "-kapak.jpg");
          },
          deleteBook: async () => {
            if (!window.confirm((book.title || book.fileName || "Bu kitap") + " cihaz kitaplığından silinsin mi?")) return;
            await window.BookLibrary.remove(book.id);
            if (state.bookId === book.id) state.bookId = null;
            await refreshLibrary(); status("Kitap cihaz kitaplığından silindi");
          }
        });
        actions.forEach((action) => {
          const button = document.createElement("button"); button.type = "button"; button.textContent = action.label;
          if (action.danger) button.className = "danger";
          button.addEventListener("click", async () => {
            menu.hidden = true;
            try { await action.run(); } catch (error) { status(error.message || "İşlem tamamlanamadı", true); }
          });
          menu.appendChild(button);
        });
        options.addEventListener("click", (event) => {
          event.stopPropagation();
          const wasOpen = !menu.hidden;
          el.libraryList.querySelectorAll(".book-card-options-menu").forEach((node) => { node.hidden = true; });
          menu.hidden = wasOpen;
        });
        item.append(options, menu);
        item.addEventListener("click", async (event) => {
          if (event.target.closest(".book-card-options, .book-card-options-menu")) return;
          try {
            const record = await window.BookLibrary.get(book.id);
            if (!record || !record.blob) throw new Error("Kitap dosyası cihazda bulunamadı.");
            const file = new File([record.blob], record.fileName, { type: record.mimeType || record.blob.type || "" });
            // Selecting a book is a forward navigation into the reader, not a request
            // to go back through the library history entry. Let openBook hide the
            // library and replace the current navigation state after parsing succeeds.
            const hadLibraryHistory = state.libraryHistoryOpen;
            state.libraryHistoryOpen = false;
            await openBook(file, record);
            if (state.bookId === record.id) {
              setPosition(record.chapterIndex || 0, record.paragraphIndex || 0, record.completed);
              status("Kaldığınız yerden açıldı");
            } else {
              state.libraryHistoryOpen = hadLibraryHistory;
            }
          } catch (error) { status(error.message || "Kitap açılamadı", true); }
        });
        activeShelf.appendChild(item);
      });

    } catch (error) {
      console.error(error);
      el.libraryList.textContent = "Cihaz kitaplığı açılamadı: " + (error.message || "Bilinmeyen hata");
      status("Cihaz kitaplığı kullanılamıyor", true);
    }
  }
  function normalizeBookFilePath(value) {
    return String(value || "").split(String.fromCharCode(92)).join("/").replace(/^\/+/, "").toLocaleLowerCase("tr-TR");
  }
  function getBookFileFingerprint(file) {
    if (!file || !Number.isFinite(Number(file.size))) return "";
    return [String(file.name || "").toLocaleLowerCase("tr-TR"), Number(file.size), Number(file.lastModified) || 0].join("|");
  }
  function getBookRecordFingerprint(record) {
    if (!record) return "";
    const size = Number.isFinite(Number(record.fileSize)) ? Number(record.fileSize) : Number(record.blob && record.blob.size);
    if (!Number.isFinite(size)) return "";
    const modified = Number.isFinite(Number(record.fileLastModified)) ? Number(record.fileLastModified) : Number(record.blob && record.blob.lastModified) || 0;
    return [String(record.fileName || "").toLocaleLowerCase("tr-TR"), size, modified].join("|");
  }
  // Compare files in bounded chunks. Metadata is only a candidate key, never proof
  // that two books have identical contents (important for files copied from backups).
  async function sameBookFileContents(left, right) {
    if (!left || !right || typeof left.slice !== "function" || typeof right.slice !== "function" || Number(left.size) !== Number(right.size)) return false;
    const chunkSize = 64 * 1024;
    for (let offset = 0; offset < left.size; offset += chunkSize) {
      const [a, b] = await Promise.all([
        left.slice(offset, Math.min(offset + chunkSize, left.size)).arrayBuffer(),
        right.slice(offset, Math.min(offset + chunkSize, right.size)).arrayBuffer()
      ]);
      if (a.byteLength !== b.byteLength) return false;
      const av = new Uint8Array(a), bv = new Uint8Array(b);
      for (let i = 0; i < av.length; i++) if (av[i] !== bv[i]) return false;
    }
    return true;
  }
  async function findExistingBookRecord(file, relativePath) {
    if (!window.BookLibrary || !file) return null;
    const records = await window.BookLibrary.list();
    const pathKey = normalizeBookFilePath(relativePath || file.webkitRelativePath || file.name);
    const fingerprint = getBookFileFingerprint(file);
    const candidates = records.filter(record =>
      (pathKey && normalizeBookFilePath(record.filePath || record.fileName) === pathKey) ||
      (fingerprint && getBookRecordFingerprint(record) === fingerprint)
    );
    for (const record of candidates) {
      if (await sameBookFileContents(file, record.blob)) return record;
    }
    return null;
  }
  async function reserveBookFingerprint(counts, fingerprint, file) {
    if (!fingerprint) return { duplicate: false, finish: () => {} };
    const previous = counts.fingerprintLocks.get(fingerprint) || Promise.resolve();
    let unlock;
    const gate = new Promise(resolve => { unlock = resolve; });
    const tail = previous.then(() => gate);
    counts.fingerprintLocks.set(fingerprint, tail);
    await previous;
    const bucket = counts.fingerprintBlobs.get(fingerprint) || [];
    try {
      for (const existing of bucket) {
        if (await sameBookFileContents(file, existing)) {
          unlock();
          return { duplicate: true, finish: () => {} };
        }
      }
      bucket.push(file);
      counts.fingerprintBlobs.set(fingerprint, bucket);
      return {
        duplicate: false,
        finish: (saved) => {
          if (!saved) {
            const index = bucket.indexOf(file);
            if (index >= 0) bucket.splice(index, 1);
            if (!bucket.length) counts.fingerprintBlobs.delete(fingerprint);
          }
          unlock();
        }
      };
    } catch (error) {
      unlock();
      throw error;
    }
  }
  async function openBook(file, savedRecord) {
    if (!file || !window.BookParser) return;
    stop(); status(file.name + " yükleniyor…");
    try {
      if (!savedRecord && window.BookLibrary) {
        try {
          savedRecord = await findExistingBookRecord(file, file.webkitRelativePath || file.name);
          if (savedRecord) status("Bu kitap zaten kitaplıkta kayıtlı; mevcut kayıt açılıyor.");
        } catch (lookupError) {
          console.warn("Yinelenen kitap kontrolü yapılamadı:", lookupError);
        }
      }
      const parsed = await window.BookParser.parseFile(file);
      if (!parsed.chapters || !parsed.chapters.length) throw new Error("Dosyada okunabilir bölüm bulunamadı.");
      parsed.chapters = parsed.chapters.map((chapter) => ({
        title: chapter.title || "Bölüm",
        paragraphs: (chapter.paragraphs || []).filter((p) => typeof p === "string" && p.trim())
      })).filter((chapter) => chapter.paragraphs.length);
      if (!parsed.chapters.length) throw new Error("Dosyada okunabilir metin bulunamadı.");
      state.book = parsed; state.flat = null; state.chapterIndex = 0; state.paragraphIndex = 0; state.sentenceOffset = 0; state.completed = false; state.elapsedMs = 0; state.elapsedStartedAt = 0; state.searchResults = []; state.activeSearchIndex = -1; updateReadingTime();
      if (el.searchInput) el.searchInput.value = "";
      if (el.searchStatus) el.searchStatus.textContent = "Kitapta ara";
      state.bookId = savedRecord ? savedRecord.id : makeBookId();
      renderBook(); showView("reader"); refreshBookmarks();
      if (el.library && !el.library.hidden && !state.libraryHistoryOpen) {
        el.library.hidden = true;
        try { history.replaceState(currentNavigationState(), "", location.href); }
        catch (navigationError) { console.warn("Okuma ekranı gezinme durumu güncellenemedi:", navigationError); }
      }
      if (savedRecord && window.BookLibrary) {
        const metadataPatch = {};
        ["author","publicationDate","firstPublicationYear","translator","description","language","publisher","filePath"].forEach((key) => {
          if (!savedRecord[key] && parsed[key]) metadataPatch[key] = parsed[key];
        });
        if (parsed.coverBlob && !savedRecord.coverBlob) metadataPatch.coverBlob = parsed.coverBlob;
        if (Object.keys(metadataPatch).length) {
          try { await window.BookLibrary.update(savedRecord.id, metadataPatch); }
          catch (metadataError) { console.warn("Kitap bilgileri güncellenemedi:", metadataError); }
        }
      }
      if (!savedRecord && window.BookLibrary) {
        try {
          await window.BookLibrary.save({
            id: state.bookId, title: parsed.title || file.name, fileName: file.name,
            author: parsed.author || "", publicationDate: parsed.publicationDate || "", firstPublicationYear: parsed.firstPublicationYear || "", filePath: file.webkitRelativePath || file.name,
            translator: parsed.translator || "", description: parsed.description || "", language: parsed.language || "", publisher: parsed.publisher || "",
            mimeType: file.type || "", fileSize: Number(file.size) || 0,
            fileLastModified: Number(file.lastModified) || 0,
            blob: file, coverBlob: parsed.coverBlob || null,
            chapterIndex: 0, paragraphIndex: 0, updatedAt: Date.now()
          });
          status("Kitap açıldı ve bu cihaza kaydedildi");
          await refreshLibrary();
        } catch (storageError) {
          console.error(storageError);
          status("Kitap açıldı ancak cihaz kitaplığına kaydedilemedi: " + (storageError.message || "Depolama hatası"), true);
        }
      }
    } catch (error) {
      console.error(error); status(error && error.message ? error.message : "Dosya açılamadı", true);
    } finally { if (el.file) el.file.value = ""; }
  }
  function updateFirstScreenImportProgress(counts) {
    const emptyState = el.libraryList && el.libraryList.querySelector(".bookshelf-empty-state");
    if (!emptyState || !counts) return;
    let panel = emptyState.querySelector(".first-screen-import-progress");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "first-screen-import-progress";
      panel.setAttribute("role", "status");
      panel.setAttribute("aria-live", "polite");
      const label = document.createElement("div");
      label.className = "first-screen-import-label";
      const track = document.createElement("div");
      track.className = "first-screen-import-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", "Kitap ekleme ilerlemesi");
      track.setAttribute("aria-valuemin", "0");
      const fill = document.createElement("div");
      fill.className = "first-screen-import-fill";
      const detail = document.createElement("div");
      detail.className = "first-screen-import-detail";
      track.appendChild(fill);
      panel.append(label, track, detail);
      const addButton = emptyState.querySelector(".launch-add-button");
      if (addButton && addButton.parentNode === emptyState) {
        addButton.insertAdjacentElement("afterend", panel);
      } else {
        emptyState.appendChild(panel);
      }
    }
    const processed = Math.min(counts.processed || 0, counts.total || 0);
    const total = Math.max(0, counts.total || 0);
    const remaining = Math.max(0, total - processed);
    const percent = total ? Math.round((processed / total) * 100) : 0;
    panel.querySelector(".first-screen-import-label").textContent =
      counts.imported + " / " + total + " Kitap yüklendi";
    const track = panel.querySelector(".first-screen-import-track");
    track.setAttribute("aria-valuemax", String(total));
    track.setAttribute("aria-valuenow", String(processed));
    panel.querySelector(".first-screen-import-fill").style.width = percent + "%";
    panel.querySelector(".first-screen-import-detail").textContent =
      percent + "% yüklendi" + (counts.skipped ? " · " + counts.skipped + " yinelenen atlandı" : "") + (counts.failed ? " · " + counts.failed + " başarısız" : "");
  }
  async function importBookFolder(fileList, progressState, deferRefresh) {
    const input = $("folderImportInput");
    const button = $("folderImportBtn");
    const panel = $("folderImportStatus");
    const ratio = $("folderImportRatio");
    const progress = $("folderImportProgress");
    const detail = $("folderImportDetail");
    if (!fileList || !fileList.length || !window.BookParser || !window.BookLibrary) return;
    const supported = Array.from(fileList).filter(file => /\.(pdf|epub|txt)$/i.test(file.name));
    const total = supported.length;
    const counts = progressState || { total, imported: 0, skipped: 0, failed: 0, processed: 0 };
    counts.skipped = Number(counts.skipped) || 0;
    let nextIndex = 0;
    if (panel) panel.hidden = false;
    if (button) button.setAttribute("aria-disabled", "true");
    if (ratio) ratio.textContent = counts.imported + " / " + counts.total;
    if (progress) { progress.max = Math.max(1, counts.total); progress.value = counts.processed; }
    if (detail) detail.textContent = total ? "Dosyalar hazırlanıyor…" : "Desteklenen PDF, EPUB veya TXT dosyası bulunamadı.";
    updateFirstScreenImportProgress(counts);
    try {
      if (!counts.knownPaths) {
        const existing = await window.BookLibrary.list();
        counts.knownPaths = new Set(existing.map(book => normalizeBookFilePath(book.filePath || book.fileName)));
        counts.knownPathFingerprints = new Map(existing.map(book => [normalizeBookFilePath(book.filePath || book.fileName), getBookRecordFingerprint(book)]));
        counts.knownFingerprints = new Set(existing.map(getBookRecordFingerprint).filter(Boolean));
        counts.fingerprintBlobs = new Map();
        existing.forEach(record => {
          const fingerprint = getBookRecordFingerprint(record);
          if (fingerprint && record.blob) {
            if (!counts.fingerprintBlobs.has(fingerprint)) counts.fingerprintBlobs.set(fingerprint, []);
            counts.fingerprintBlobs.get(fingerprint).push(record.blob);
          }
        });
        counts.fingerprintLocks = new Map();
        counts.reservedPaths = new Set();
      }
      const known = counts.knownPaths;
      const knownFingerprints = counts.knownFingerprints || (counts.knownFingerprints = new Set());
      const worker = async () => {
        while (true) {
          const index = nextIndex++;
          if (index >= total) return;
          const file = supported[index];
          const relativePath = file.webkitRelativePath || file.name;
          const key = normalizeBookFilePath(relativePath);
          const fingerprint = getBookFileFingerprint(file);
          const previousPathFingerprint = counts.knownPathFingerprints.get(key);
          const hadKnownPath = known.has(key);
          let reservedPath = false;
          let fingerprintReservation = null;
          try {
            if (counts.reservedPaths.has(key)) {
              const duplicateError = new Error("Bu dosya yolu içe aktarma sırasında zaten işleniyor.");
              duplicateError.code = "DUPLICATE_BOOK";
              throw duplicateError;
            }
            fingerprintReservation = await reserveBookFingerprint(counts, fingerprint, file);
            if (fingerprintReservation.duplicate) {
              const duplicateError = new Error("Bu dosya kitaplıkta zaten var.");
              duplicateError.code = "DUPLICATE_BOOK";
              throw duplicateError;
            }
            known.add(key);
            counts.knownPathFingerprints.set(key, fingerprint);
            counts.reservedPaths.add(key);
            reservedPath = true;
            const parsed = await window.BookParser.parseFile(file);
            const chapters = (parsed.chapters || []).map(chapter => ({
              title: chapter.title || "Bölüm",
              paragraphs: (chapter.paragraphs || []).filter(paragraph => typeof paragraph === "string" && paragraph.trim())
            })).filter(chapter => chapter.paragraphs.length);
            if (!chapters.length) throw new Error("Okunabilir metin bulunamadı.");
            await window.BookLibrary.save({
              id: makeBookId(),
              title: parsed.title || file.name,
              fileName: file.name,
              author: parsed.author || "",
              publicationDate: parsed.publicationDate || "",
              firstPublicationYear: parsed.firstPublicationYear || "",
              filePath: relativePath,
              translator: parsed.translator || "",
              description: parsed.description || "",
              language: parsed.language || "",
              publisher: parsed.publisher || "",
              mimeType: file.type || "",
              fileSize: Number(file.size) || 0,
              fileLastModified: Number(file.lastModified) || 0,
              blob: file,
              coverBlob: parsed.coverBlob || null,
              chapterIndex: 0,
              paragraphIndex: 0,
              updatedAt: Date.now()
            });
            counts.imported++;
            if (fingerprintReservation) fingerprintReservation.finish(true);
          } catch (error) {
            if (fingerprintReservation && !fingerprintReservation.duplicate) fingerprintReservation.finish(false);
            if (reservedPath) {
              counts.reservedPaths.delete(key);
              if (hadKnownPath) counts.knownPathFingerprints.set(key, previousPathFingerprint);
              else { known.delete(key); counts.knownPathFingerprints.delete(key); }
            }
            if (error && error.code === "DUPLICATE_BOOK") counts.skipped++;
            else counts.failed++;
            console.warn("Klasör içe aktarma başarısız:", file.name, error);
          } finally {
            counts.processed++;
            if (ratio) ratio.textContent = counts.imported + " / " + counts.total;
            if (progress) progress.value = counts.processed;
            if (detail) detail.textContent = counts.processed + " / " + counts.total + " dosya işlendi" + (counts.skipped ? " · " + counts.skipped + " yinelenen atlandı" : "") + (counts.failed ? " · " + counts.failed + " başarısız" : "");
            updateFirstScreenImportProgress(counts);
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(2, total) }, () => worker()));
      if (!deferRefresh) await refreshLibrary();
      if (detail) detail.textContent = "Tamamlandı · " + counts.imported + " dosya içe aktarıldı" + (counts.skipped ? " · " + counts.skipped + " yinelenen atlandı" : "") + (counts.failed ? " · " + counts.failed + " başarısız" : "");
      status(counts.imported + " / " + counts.total + " dosya içe aktarıldı");
    } catch (error) {
      if (detail) detail.textContent = "İçe aktarma durdu: " + (error.message || "Bilinmeyen hata");
      status("Klasör içe aktarılamadı", true);
    } finally {
      // Native folder import owns the lock for the entire multi-file session.
      if (!progressState && button) button.removeAttribute("aria-disabled");
      if (input) input.value = "";
    }
  }
  function bindEvents() {
    if (el.file) el.file.addEventListener("change", (event) => openBook(event.target.files && event.target.files[0]));
    if ($("folderImportBtn")) $("folderImportBtn").addEventListener("click", async (event) => {
      if (!window.NativeFolderImport || !window.NativeFolderImport.pickFolder) return;
      event.preventDefault();
      const folderButton = $("folderImportBtn");
      if (folderButton && folderButton.getAttribute("aria-disabled") === "true") return;
      if (folderButton) folderButton.setAttribute("aria-disabled", "true");
      try {
        const result = await window.NativeFolderImport.pickFolder();
        if (!result || !result.files || !result.files.length) return;
        const counts = { total: result.files.length, imported: 0, skipped: 0, failed: 0, processed: 0 };
        const panel = $("folderImportStatus");
        const ratio = $("folderImportRatio");
        const progress = $("folderImportProgress");
        const detail = $("folderImportDetail");
        if (panel) panel.hidden = false;
        if (ratio) ratio.textContent = "0 / " + counts.total;
        if (progress) { progress.max = Math.max(1, counts.total); progress.value = 0; }
        if (detail) detail.textContent = "Klasördeki dosyalar sırayla hazırlanıyor…";
        updateFirstScreenImportProgress(counts);
        // Adapt native read concurrency to the largest known file in the next batch.
        // Small files use three parallel bridge reads; medium files use two; large
        // or unknown-size files stay conservative to avoid Android memory spikes.
        for (let offset = 0; offset < result.files.length;) {
          const candidates = result.files.slice(offset, offset + 3);
          const knownSizes = candidates.map(item => Number(item.size) || 0).filter(size => size > 0);
          const largestKnownSize = knownSizes.length ? Math.max(...knownSizes) : 0;
          const hasUnknownSize = candidates.some(item => !(Number(item.size) > 0));
          const batchSize = hasUnknownSize ? 1 : largestKnownSize > 32 * 1024 * 1024 ? 1 : largestKnownSize > 12 * 1024 * 1024 ? 2 : 3;
          const batchItems = result.files.slice(offset, offset + batchSize);
          offset += batchItems.length;
          const readResults = await Promise.all(batchItems.map(async (item) => {
            try {
              const data = await window.NativeFolderImport.readFile({ uri: item.uri });
              const binary = atob(data.base64);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
              const file = new File([bytes], item.name, { type: item.mimeType || "application/octet-stream", lastModified: Number.isFinite(Number(item.lastModified)) ? Number(item.lastModified) : 0 });
              Object.defineProperty(file, "webkitRelativePath", { value: item.relativePath || item.name });
              return { file, item };
            } catch (error) {
              return { error, item };
            }
          }));
          const readyFiles = [];
          for (const resultItem of readResults) {
            if (resultItem.file) readyFiles.push(resultItem.file);
            else {
              counts.failed++;
              counts.processed++;
              console.warn("Klasör dosyası okunamadı:", resultItem.item.name, resultItem.error);
            }
          }
          if (readyFiles.length) await importBookFolder(readyFiles, counts, true);
          if (ratio) ratio.textContent = counts.imported + " / " + counts.total;
          if (progress) progress.value = counts.processed;
          if (detail) detail.textContent = counts.processed + " / " + counts.total + " dosya işlendi" + (counts.skipped ? " · " + counts.skipped + " yinelenen atlandı" : "") + (counts.failed ? " · " + counts.failed + " başarısız" : "");
          updateFirstScreenImportProgress(counts);
        }
        updateFirstScreenImportProgress(counts);
        await refreshLibrary();
        if (detail) detail.textContent = "Tamamlandı · " + counts.imported + " dosya içe aktarıldı" + (counts.skipped ? " · " + counts.skipped + " yinelenen atlandı" : "") + (counts.failed ? " · " + counts.failed + " başarısız" : "");
        updateFirstScreenImportProgress(counts);
        status(counts.imported + " / " + counts.total + " dosya içe aktarıldı");
      } catch (error) {
        console.error("Klasör seçimi başarısız:", error);
        status("Klasör seçilemedi: " + (error.message || "Erişim hatası"), true);
      } finally {
        if (folderButton) folderButton.removeAttribute("aria-disabled");
      }
    });
    if ($("folderImportInput")) $("folderImportInput").addEventListener("change", event => importBookFolder(event.target.files));
    if (el.play) el.play.addEventListener("click", togglePlayback);
    if (el.seek) el.seek.addEventListener("change", () => {
      if (!state.book) return; stop();
      const item = flatParagraphs()[Number(el.seek.value)];
      if (item) setPosition(item.ci, item.pi);
    });
    if (el.chapter) el.chapter.addEventListener("change", () => { stop(); setPosition(Number(el.chapter.value), 0); });
    if (el.searchInput) el.searchInput.addEventListener("input", () => { state.activeSearchIndex = 0; updateBookSearch(); });
    if (el.searchPrev) el.searchPrev.addEventListener("click", () => goToSearchResult(-1));
    if (el.searchNext) el.searchNext.addEventListener("click", () => goToSearchResult(1));
    if ($("addBookmarkBtn")) $("addBookmarkBtn").addEventListener("click", addCurrentBookmark);
    if ($("chapterListBtn")) $("chapterListBtn").addEventListener("click", () => openChapterList($("chapterListPanel").hidden));
    if ($("closeChapterListBtn")) $("closeChapterListBtn").addEventListener("click", () => openChapterList(false));
    if ($("toggleViewBtn")) $("toggleViewBtn").addEventListener("click", () => {
      showView(state.view === "player" ? "reader" : "player");
    });
    if ($("toggleSettingsBtn")) $("toggleSettingsBtn").addEventListener("click", () => openSettings(true));
    if ($("toggleLibraryBtn")) $("toggleLibraryBtn").addEventListener("click", openLibraryPanel);
    if ($("closeLibraryBtn")) $("closeLibraryBtn").addEventListener("click", closeLibraryPanel);
    if ($("closeSettingsBtn")) $("closeSettingsBtn").addEventListener("click", () => openSettings(false));
    if ($("prevBtn")) $("prevBtn").addEventListener("click", () => { if (state.book) { stop(); setPosition(Math.max(0, state.chapterIndex - 1), 0); } });
    if ($("nextBtn")) $("nextBtn").addEventListener("click", () => { if (state.book) { stop(); setPosition(Math.min(state.book.chapters.length - 1, state.chapterIndex + 1), 0); } });
    if ($("rewBtn")) $("rewBtn").addEventListener("click", () => moveParagraph(-1));
    if ($("fwdBtn")) $("fwdBtn").addEventListener("click", () => moveParagraph(1));
    if (el.rate) el.rate.addEventListener("change", () => { if (state.engine) state.engine.rate = Number(el.rate.value) || 1; updateReadingTime(); });
    if (el.voice) el.voice.addEventListener("change", () => { if (state.engine) state.engine.voiceURI = el.voice.value; });
    if (el.sleep) el.sleep.addEventListener("change", () => setSleepTimer(Number(el.sleep.value)));
    if ($("pauseRange") && state.engine) {
      state.engine.pauseMs = Number($("pauseRange").value) || 0;
      $("pauseRange").addEventListener("input", () => { state.engine.pauseMs = Number($("pauseRange").value) || 0; });
    }
    const customFontInput = $("customFontInput");
    if (customFontInput) customFontInput.addEventListener("change", async () => {
      const file = customFontInput.files && customFontInput.files[0];
      if (!file) return;
      const statusNode = $("customFontStatus");
      if (!window.ReaderCustomFonts) { if (statusNode) statusNode.textContent = "Font ekleme modülü yüklenemedi."; return; }
      try {
        if (statusNode) statusNode.textContent = "Yazı tipi ekleniyor…";
        const saved = await window.ReaderCustomFonts.save(file);
        let option = $("fontFamilySelect").querySelector('option[value="' + saved.id + '"]');
        if (!option) { option = document.createElement("option"); option.value = saved.id; option.textContent = saved.name + " (Eklenen)"; $("fontFamilySelect").appendChild(option); }
        $("fontFamilySelect").value = saved.id;
        await window.ReaderCustomFonts.apply(saved.id);
        applySettings();
        if (statusNode) statusNode.textContent = saved.name + " eklendi ve seçildi. Bu cihazda saklanır.";
      } catch (error) {
        if (statusNode) statusNode.textContent = error && error.message ? error.message : "Font eklenemedi.";
      } finally { customFontInput.value = ""; }
    });
    const downloadFreeFontsBtn = $("downloadFreeFontsBtn");
    if (downloadFreeFontsBtn) downloadFreeFontsBtn.addEventListener("click", async () => {
      const statusNode = $("customFontStatus");
      if (!window.ReaderCustomFonts || !window.ReaderCustomFonts.installFreeFonts) {
        if (statusNode) statusNode.textContent = "Ücretsiz font indirme modülü yüklenemedi.";
        return;
      }
      downloadFreeFontsBtn.disabled = true;
      try {
        if (statusNode) statusNode.textContent = "Ücretsiz fontlar indiriliyor: 0 / 5";
        const result = await window.ReaderCustomFonts.installFreeFonts((done, total, name) => {
          if (statusNode) statusNode.textContent = "İndiriliyor: " + done + " / " + total + " · " + name;
        });
        const select = $("fontFamilySelect");
        result.installed.forEach((font) => {
          if (!select.querySelector('option[value="' + font.id + '"]')) {
            const option = document.createElement("option");
            option.value = font.id;
            option.textContent = font.name + " (Ücretsiz, indirildi)";
            select.appendChild(option);
          }
        });
        if (statusNode) {
          statusNode.textContent = result.installed.length + " font bu cihaza kaydedildi." +
            (result.failed.length ? " İndirilemeyen: " + result.failed.map((item) => item.name).join(", ") : " İnternet olmadan da kullanılabilir.") +
            " Kullanmak için Yazı Tipi listesinden seç.";
        }
      } catch (error) {
        if (statusNode) statusNode.textContent = error && error.message ? error.message : "Fontlar indirilemedi.";
      } finally {
        downloadFreeFontsBtn.disabled = false;
      }
    });
    if (window.ReaderCustomFonts) {
      const storedSettings = JSON.parse(localStorage.getItem("aiBookReaderSettings") || "{}");
      const fontSelect = $("fontFamilySelect");
      window.ReaderCustomFonts.list().then((savedFonts) => {
        savedFonts.forEach((saved) => {
          if (!fontSelect.querySelector('option[value="' + saved.id + '"]')) {
            const option = document.createElement("option");
            option.value = saved.id;
            option.textContent = saved.name + (saved.id.startsWith("custom-font-free-") ? " (Ücretsiz, indirildi)" : " (Eklenen)");
            fontSelect.appendChild(option);
          }
        });
        if (storedSettings.fontFamily && storedSettings.fontFamily.startsWith("custom-font-")) {
          const saved = savedFonts.find((item) => item.id === storedSettings.fontFamily);
          if (!saved) return;
          fontSelect.value = saved.id;
          window.ReaderCustomFonts.apply(saved.id).then(applySettings).catch((error) => console.warn("Özel yazı tipi yüklenemedi", error));
        }
      }).catch((error) => console.warn("Kayıtlı yazı tipleri listelenemedi", error));
    }
    ["themeSelect", "accentInput", "fontSizeRange", "fontFamilySelect", "blurToggle", "waveformToggle", "buttonDisplaySelect"].forEach((id) => {
      const node = $(id); if (node) { node.addEventListener("input", applySettings); node.addEventListener("change", applySettings); }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" || event.key === "BrowserBack") {
        event.preventDefault();
        navigateBack();
        return;
      }
      if (event.target && ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName)) return;
      if (event.code === "Space" && state.book) { event.preventDefault(); togglePlayback(); }
    });
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
      window.CapacitorAppBackHandlerReady = true;
      document.addEventListener("backbutton", (event) => { event.preventDefault(); navigateBack(); });
    }
    initializeNavigationState();
    window.addEventListener("beforeunload", () => { stop(); if (state.sleepTimer) clearTimeout(state.sleepTimer); });
    window.addEventListener("focus", receiveSharedCover);
    document.addEventListener("resume", receiveSharedCover);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") receiveSharedCover(); });
  }
  function init() {
    if (!window.TTSEngine || !window.BookParser || !window.BookSearch) { status("Kitap veya ses modülü yüklenemedi", true); return; }
    state.engine = new window.TTSEngine();
    state.engine.onError = (error) => { state.isPlaying = false; pauseElapsedClock(); state.nativeQueueActive = false; releaseScreenWakeLock(); updateButton(); status(error && error.message ? error.message : "Seslendirme hatası", true); };
    state.engine.onStart = () => status("Okunuyor");
    state.engine.onNativePause = () => {
      if (!state.isPlaying) return;
      state.isPlaying = false;
      pauseElapsedClock();
      releaseScreenWakeLock();
      updateButton();
      status("Bildirimden duraklatıldı");
    };
    state.engine.onNativeResume = () => {
      if (state.isPlaying) return;
      state.isPlaying = true;
      startElapsedClock();
      requestScreenWakeLock();
      updateButton();
      status("Okunuyor");
    };
    state.engine.onNativeStop = () => {
      // A notification Stop can arrive while the UI is already paused.
      // Always clear the native queue flag so the next in-app Play starts a fresh queue.
      const hadActivePlayback = state.isPlaying || state.nativeQueueActive;
      state.isPlaying = false;
      state.nativeQueueActive = false;
      pauseElapsedClock();
      releaseScreenWakeLock();
      updateButton();
      if (hadActivePlayback) status("Sesli okuma durduruldu");
    };
    state.engine.onBoundary = (charIndex) => updateSentenceHighlight(state.chapterIndex, state.paragraphIndex, charIndex);
    loadSettings(); bindEvents(); populateVoices(); refreshLibrary(); updateReadingTime();
    setTimeout(receiveSharedCover, 700);
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = populateVoices;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && state.isPlaying) requestScreenWakeLock();
    });
    status("Hazır · PDF, EPUB veya TXT açabilirsiniz");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
