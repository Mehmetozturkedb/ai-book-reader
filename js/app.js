(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const engine = new window.TTSEngine();
  const state = {
    book: null,
    chapterIndex: 0,
    paragraphIndex: 0,
    playing: false,
    sleepTimer: null,
    paragraphs: [],
    totalParagraphs: 0
  };

  const elements = {
    fileInput: $("fileInput"),
    statusText: $("statusText"),
    bookTitle: $("bookTitle"),
    bookMeta: $("bookMeta"),
    coverInitials: $("coverInitials"),
    readerContent: $("readerContent"),
    chapterSelect: $("chapterSelect"),
    playBtn: $("playBtn"),
    seekRange: $("seekRange"),
    currentPosLabel: $("currentPosLabel"),
    percentLabel: $("percentLabel"),
    voiceSelect: $("voiceSelect"),
    rateSelect: $("rateSelect"),
    sleepSelect: $("sleepSelect"),
    playerView: $("playerView"),
    readerView: $("readerView"),
    settingsDrawer: $("settingsDrawer")
  };

  function setStatus(message) {
    if (elements.statusText) elements.statusText.textContent = message;
  }

  function getAllParagraphs() {
    if (!state.book) return [];
    return state.book.chapters.flatMap((chapter, chapterIndex) =>
      chapter.paragraphs.map((text, paragraphIndex) => ({
        chapterIndex,
        paragraphIndex,
        text
      }))
    );
  }

  function currentChapter() {
    return state.book && state.book.chapters[state.chapterIndex];
  }

  function currentParagraph() {
    const chapter = currentChapter();
    return chapter && chapter.paragraphs[state.paragraphIndex];
  }

  function globalPosition() {
    let count = 0;
    for (let i = 0; i < state.chapterIndex; i++) {
      count += state.book.chapters[i].paragraphs.length;
    }
    return count + state.paragraphIndex;
  }

  function updateProgress() {
    const position = state.totalParagraphs ? globalPosition() + (currentParagraph() ? 1 : 0) : 0;
    const percent = state.totalParagraphs
      ? Math.round((position / state.totalParagraphs) * 100)
      : 0;

    if (elements.seekRange) elements.seekRange.value = String(percent);
    if (elements.currentPosLabel) {
      elements.currentPosLabel.textContent = position + " / " + state.totalParagraphs;
    }
    if (elements.percentLabel) elements.percentLabel.textContent = "%" + percent;
  }

  function updateActiveParagraph() {
    if (!elements.readerContent) return;
    const paragraphs = elements.readerContent.querySelectorAll("[data-paragraph-index]");
    paragraphs.forEach((paragraph) => {
      const active = Number(paragraph.dataset.paragraphIndex) === state.paragraphIndex;
      paragraph.classList.toggle("active-para", active);
      if (active && elements.readerView.classList.contains("active")) {
        paragraph.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }

  function renderChapter() {
    const chapter = currentChapter();
    if (!chapter || !elements.readerContent) return;

    elements.readerContent.replaceChildren();
    chapter.paragraphs.forEach((text, index) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      paragraph.dataset.paragraphIndex = String(index);
      paragraph.addEventListener("click", () => {
        const resume = state.playing;
        stopPlayback();
        state.paragraphIndex = index;
        updateActiveParagraph();
        updateProgress();
        if (resume) playCurrentParagraph();
      });
      elements.readerContent.appendChild(paragraph);
    });

    if (elements.chapterSelect) {
      elements.chapterSelect.value = String(state.chapterIndex);
    }
    updateActiveParagraph();
    updateProgress();
  }

  function updateBookDetails() {
    if (!state.book) return;
    if (elements.bookTitle) elements.bookTitle.textContent = state.book.title;
    if (elements.bookMeta) {
      elements.bookMeta.textContent =
        state.book.chapters.length + " bölüm · " + state.totalParagraphs + " paragraf";
    }
    if (elements.coverInitials) {
      const words = state.book.title.trim().split(/\s+/).filter(Boolean);
      elements.coverInitials.textContent = words.slice(0, 2)
        .map((word) => word.charAt(0).toLocaleUpperCase("tr-TR")).join("") || "AI";
    }
    if (elements.chapterSelect) {
      elements.chapterSelect.replaceChildren();
      state.book.chapters.forEach((chapter, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = chapter.title || ("Bölüm " + (index + 1));
        elements.chapterSelect.appendChild(option);
      });
    }
  }

  function stopPlayback() {
    engine.stop();
    state.playing = false;
    if (elements.playBtn) elements.playBtn.textContent = "▶";
  }

  function setChapter(chapterIndex, paragraphIndex) {
    if (!state.book) return;
    const nextIndex = Math.max(0, Math.min(chapterIndex, state.book.chapters.length - 1));
    stopPlayback();
    state.chapterIndex = nextIndex;
    const chapter = currentChapter();
    state.paragraphIndex = Math.max(0, Math.min(
      paragraphIndex || 0,
      Math.max(0, chapter.paragraphs.length - 1)
    ));
    renderChapter();
  }

  function advanceParagraph() {
    if (!state.book) return;
    const chapter = currentChapter();
    if (state.paragraphIndex + 1 < chapter.paragraphs.length) {
      state.paragraphIndex++;
      updateActiveParagraph();
      updateProgress();
      playCurrentParagraph();
      return;
    }

    if (state.chapterIndex + 1 < state.book.chapters.length) {
      state.chapterIndex++;
      state.paragraphIndex = 0;
      renderChapter();
      playCurrentParagraph();
      return;
    }

    stopPlayback();
    setStatus("Kitap tamamlandı");
  }

  function playCurrentParagraph() {
    const text = currentParagraph();
    if (!text) {
      setStatus("Önce bir kitap aç");
      return;
    }

    state.playing = true;
    if (elements.playBtn) elements.playBtn.textContent = "Ⅱ";
    updateActiveParagraph();
    updateProgress();
    setStatus("Seslendiriliyor");

    engine.speakParagraph(text, () => {
      if (state.playing) advanceParagraph();
    });
  }

  function togglePlayback() {
    if (!state.book) {
      setStatus("Önce PDF, EPUB veya TXT dosyası aç");
      return;
    }
    if (state.playing) {
      stopPlayback();
      setStatus("Duraklatıldı");
    } else {
      playCurrentParagraph();
    }
  }

  function loadBook(book) {
    stopPlayback();
    state.book = book;
    state.chapterIndex = 0;
    state.paragraphIndex = 0;
    state.totalParagraphs = book.chapters.reduce(
      (total, chapter) => total + chapter.paragraphs.length, 0
    );
    updateBookDetails();
    renderChapter();
    setStatus("Kitap hazır");
  }

  async function openSelectedFile(file) {
    if (!file) return;
    if (!window.BookParser) {
      setStatus("Kitap ayrıştırıcı yüklenemedi");
      return;
    }

    stopPlayback();
    setStatus("Dosya okunuyor…");
    try {
      const book = await window.BookParser.parseFile(file);
      if (!book || !Array.isArray(book.chapters) || !book.chapters.length) {
        throw new Error("Dosyada okunabilir bölüm bulunamadı.");
      }
      loadBook(book);
    } catch (error) {
      console.error("Book loading failed:", error);
      setStatus(error && error.message ? error.message : "Dosya açılamadı");
    } finally {
      if (elements.fileInput) elements.fileInput.value = "";
    }
  }

  function populateVoices() {
    if (!elements.voiceSelect) return;
    const previous = elements.voiceSelect.value;
    const voices = engine.getVoices();
    elements.voiceSelect.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Varsayılan Ses";
    elements.voiceSelect.appendChild(defaultOption);

    voices.forEach((voice) => {
      const option = document.createElement("option");
      option.value = voice.voiceURI;
      option.textContent = voice.name + " (" + voice.lang + ")";
      elements.voiceSelect.appendChild(option);
    });

    if (voices.some((voice) => voice.voiceURI === previous)) {
      elements.voiceSelect.value = previous;
    }
  }

  function startSleepTimer(minutes) {
    if (state.sleepTimer) clearTimeout(state.sleepTimer);
    state.sleepTimer = null;
    if (minutes > 0) {
      state.sleepTimer = setTimeout(() => {
        stopPlayback();
        setStatus("Uyku zamanlayıcısı durdurdu");
        if (elements.sleepSelect) elements.sleepSelect.value = "0";
      }, minutes * 60 * 1000);
    }
  }

  function setView(showReader) {
    if (!elements.playerView || !elements.readerView) return;
    elements.playerView.classList.toggle("active", !showReader);
    elements.readerView.classList.toggle("active", showReader);
    const button = $("toggleViewBtn");
    if (button) button.textContent = showReader ? "Oynatıcı Modu" : "Metin Modu";
    if (showReader) updateActiveParagraph();
  }

  function bind(id, event, handler) {
    const element = $(id);
    if (element) element.addEventListener(event, handler);
  }

  bind("fileInput", "change", (event) => {
    openSelectedFile(event.target.files && event.target.files[0]);
  });
  bind("playBtn", "click", togglePlayback);
  bind("prevBtn", "click", () => setChapter(state.chapterIndex - 1, 0));
  bind("nextBtn", "click", () => setChapter(state.chapterIndex + 1, 0));
  bind("rewBtn", "click", () => {
    if (!state.book) return;
    stopPlayback();
    if (state.paragraphIndex > 0) state.paragraphIndex--;
    else if (state.chapterIndex > 0) {
      state.chapterIndex--;
      state.paragraphIndex = Math.max(0, currentChapter().paragraphs.length - 1);
      renderChapter();
    }
    updateActiveParagraph();
    updateProgress();
    setStatus("Önceki paragraf");
  });
  bind("fwdBtn", "click", () => {
    if (!state.book) return;
    stopPlayback();
    if (state.paragraphIndex + 1 < currentChapter().paragraphs.length) {
      state.paragraphIndex++;
    } else if (state.chapterIndex + 1 < state.book.chapters.length) {
      state.chapterIndex++;
      state.paragraphIndex = 0;
      renderChapter();
    }
    updateActiveParagraph();
    updateProgress();
    setStatus("Sonraki paragraf");
  });
  bind("chapterSelect", "change", (event) => {
    setChapter(Number(event.target.value), 0);
  });
  bind("toggleViewBtn", "click", () => {
    setView(!elements.readerView.classList.contains("active"));
  });
  bind("toggleSettingsBtn", "click", () => {
    if (elements.settingsDrawer) {
      elements.settingsDrawer.classList.add("open");
      elements.settingsDrawer.setAttribute("aria-hidden", "false");
    }
  });
  bind("closeSettingsBtn", "click", () => {
    if (elements.settingsDrawer) {
      elements.settingsDrawer.classList.remove("open");
      elements.settingsDrawer.setAttribute("aria-hidden", "true");
    }
  });
  bind("rateSelect", "change", (event) => {
    engine.rate = Number(event.target.value) || 1;
  });
  bind("voiceSelect", "change", (event) => {
    engine.voiceURI = event.target.value;
    if (state.playing) {
      stopPlayback();
      playCurrentParagraph();
    }
  });
  bind("sleepSelect", "change", (event) => {
    startSleepTimer(Number(event.target.value) || 0);
  });
  bind("seekRange", "change", (event) => {
    if (!state.book || !state.totalParagraphs) return;
    const resume = state.playing;
    stopPlayback();
    const target = Math.min(
      state.totalParagraphs - 1,
      Math.round((Number(event.target.value) / 100) * (state.totalParagraphs - 1))
    );
    const item = getAllParagraphs()[target];
    if (item) {
      state.chapterIndex = item.chapterIndex;
      state.paragraphIndex = item.paragraphIndex;
      renderChapter();
      if (resume) playCurrentParagraph();
    }
  });

  bind("themeSelect", "change", (event) => {
    document.body.classList.remove("theme-amoled", "theme-slate", "theme-sepia", "theme-light");
    document.body.classList.add(event.target.value);
  });
  bind("accentInput", "input", (event) => {
    document.documentElement.style.setProperty("--accent", event.target.value);
  });
  bind("blurToggle", "change", (event) => {
    document.body.classList.toggle("blur-on", event.target.checked);
  });
  bind("waveformToggle", "change", (event) => {
    document.body.classList.toggle("no-waveform", !event.target.checked);
  });
  bind("fontFamilySelect", "change", (event) => {
    const fonts = {
      serif: 'Georgia, "Times New Roman", serif',
      sans: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      mono: 'ui-monospace, "Courier New", monospace'
    };
    document.documentElement.style.setProperty("--reader-font", fonts[event.target.value] || fonts.serif);
  });
  bind("fontSizeRange", "input", (event) => {
    document.documentElement.style.setProperty("--reader-size", Number(event.target.value) + "px");
  });
  bind("pauseRange", "input", (event) => {
    engine.pauseMs = Number(event.target.value) || 0;
  });

  engine.onError = (error) => {
    state.playing = false;
    if (elements.playBtn) elements.playBtn.textContent = "▶";
    setStatus(error && error.message ? error.message : "Seslendirme hatası");
  };

  if (window.speechSynthesis) {
    populateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", populateVoices);
  } else {
    setStatus("Bu tarayıcı seslendirmeyi desteklemiyor");
  }

  updateProgress();
})();
