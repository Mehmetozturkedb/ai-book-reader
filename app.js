(function () {
  const STORAGE_KEY = "ai_book_reader_v1";

  const els = {
    fileInput: document.getElementById("fileInput"),
    toggleViewBtn: document.getElementById("toggleViewBtn"),
    toggleSettingsBtn: document.getElementById("toggleSettingsBtn"),
    closeSettingsBtn: document.getElementById("closeSettingsBtn"),
    settingsDrawer: document.getElementById("settingsDrawer"),
    playerView: document.getElementById("playerView"),
    readerView: document.getElementById("readerView"),
    statusText: document.getElementById("statusText"),
    coverInitials: document.getElementById("coverInitials"),
    bookTitle: document.getElementById("bookTitle"),
    bookMeta: document.getElementById("bookMeta"),
    seekRange: document.getElementById("seekRange"),
    currentPosLabel: document.getElementById("currentPosLabel"),
    percentLabel: document.getElementById("percentLabel"),
    prevBtn: document.getElementById("prevBtn"),
    rewBtn: document.getElementById("rewBtn"),
    playBtn: document.getElementById("playBtn"),
    fwdBtn: document.getElementById("fwdBtn"),
    nextBtn: document.getElementById("nextBtn"),
    rateSelect: document.getElementById("rateSelect"),
    voiceSelect: document.getElementById("voiceSelect"),
    sleepSelect: document.getElementById("sleepSelect"),
    chapterSelect: document.getElementById("chapterSelect"),
    readerContent: document.getElementById("readerContent"),
    themeSelect: document.getElementById("themeSelect"),
    accentInput: document.getElementById("accentInput"),
    blurToggle: document.getElementById("blurToggle"),
    waveformToggle: document.getElementById("waveformToggle"),
    fontFamilySelect: document.getElementById("fontFamilySelect"),
    fontSizeRange: document.getElementById("fontSizeRange"),
    pauseRange: document.getElementById("pauseRange")
  };

  const tts = new window.TTSEngine();

  const state = {
    book: null,
    chapterIndex: 0,
    paraIndex: 0,
    isPlaying: false,
    readerMode: false,
    sleepTimerId: null,
    settings: {
      theme: "theme-amoled",
      accent: "#e11d48",
      blur: true,
      waveform: true,
      fontFamily: "serif",
      fontSize: 19,
      pauseMs: 300,
      rate: 1,
      voiceURI: ""
    }
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && saved.settings) {
        state.settings = Object.assign({}, state.settings, saved.settings);
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      const payload = {
        settings: state.settings,
        lastBook: state.book
          ? {
              title: state.book.title,
              chapterIndex: state.chapterIndex,
              paraIndex: state.paraIndex
            }
          : null
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function applySettings() {
    const s = state.settings;
    document.body.className = "";
    document.body.classList.add(s.theme);
    if (s.blur) document.body.classList.add("blur-on");
    if (!s.waveform) document.body.classList.add("no-waveform");

    document.documentElement.style.setProperty("--accent", s.accent);
    document.documentElement.style.setProperty("--reader-size", `${s.fontSize}px`);

    const fontMap = {
      serif: 'Georgia, "Times New Roman", serif',
      sans: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
      mono: 'ui-monospace, SFMono-Regular, Menlo, monospace'
    };
    document.documentElement.style.setProperty("--reader-font", fontMap[s.fontFamily] || fontMap.serif);

    els.themeSelect.value = s.theme;
    els.accentInput.value = s.accent;
    els.blurToggle.checked = Boolean(s.blur);
    els.waveformToggle.checked = Boolean(s.waveform);
    els.fontFamilySelect.value = s.fontFamily;
    els.fontSizeRange.value = s.fontSize;
    els.pauseRange.value = s.pauseMs;
    els.rateSelect.value = String(s.rate);

    tts.rate = Number(s.rate) || 1;
    tts.pauseMs = Number(s.pauseMs) || 300;
    tts.voiceURI = s.voiceURI || "";
  }

  function populateVoices() {
    const voices = tts.getVoices();
    const current = state.settings.voiceURI || els.voiceSelect.value;
    els.voiceSelect.innerHTML = '<option value="">Varsayılan Ses</option>';
    voices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      if (v.voiceURI === current) opt.selected = true;
      els.voiceSelect.appendChild(opt);
    });
  }

  function getCurrentChapter() {
    if (!state.book || !state.book.chapters.length) return null;
    return state.book.chapters[state.chapterIndex] || state.book.chapters[0];
  }

  function renderBookUI() {
    if (!state.book) {
      els.bookTitle.textContent = "Kitap Seçilmedi";
      els.bookMeta.textContent = "PDF, EPUB veya TXT yükleyerek başla";
      els.coverInitials.textContent = "AI";
      els.chapterSelect.innerHTML = "";
      els.readerContent.innerHTML =
        '<p class="placeholder">Okumak için yukarıdan bir PDF, EPUB veya TXT dosyası seç.</p>';
      els.seekRange.max = 0;
      els.seekRange.value = 0;
      els.currentPosLabel.textContent = "0 / 0";
      els.percentLabel.textContent = "%0";
      return;
    }

    const ch = getCurrentChapter();
    const totalParas = ch ? ch.paragraphs.length : 0;
    const words = (state.book.title || "AI").trim().split(/\s+/);
    els.coverInitials.textContent = words
      .slice(0, 2)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase() || "AI";

    els.bookTitle.textContent = state.book.title;
    els.bookMeta.textContent = `${ch ? ch.title : ""} • Bölüm ${state.chapterIndex + 1}/${state.book.chapters.length}`;

    els.chapterSelect.innerHTML = "";
    state.book.chapters.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${idx + 1}. ${c.title}`;
      if (idx === state.chapterIndex) opt.selected = true;
      els.chapterSelect.appendChild(opt);
    });

    els.readerContent.innerHTML = "";
    if (ch) {
      ch.paragraphs.forEach((pText, idx) => {
        const p = document.createElement("p");
        p.textContent = pText;
        if (idx === state.paraIndex) p.classList.add("active-para");
        p.addEventListener("click", () => {
          state.paraIndex = idx;
          highlightActivePara(true);
          startPlayback();
        });
        els.readerContent.appendChild(p);
      });
    }

    els.seekRange.max = Math.max(0, totalParas - 1);
    els.seekRange.value = Math.min(state.paraIndex, Math.max(0, totalParas - 1));
    const pct = totalParas > 0 ? Math.round(((state.paraIndex + 1) / totalParas) * 100) : 0;
    els.currentPosLabel.textContent = `${Math.min(state.paraIndex + 1, totalParas)} / ${totalParas}`;
    els.percentLabel.textContent = `%${pct}`;
  }

  function highlightActivePara(shouldScroll) {
    const ch = getCurrentChapter();
    const totalParas = ch ? ch.paragraphs.length : 0;
    const paras = els.readerContent.querySelectorAll("p");
    paras.forEach((p, idx) => {
      p.classList.toggle("active-para", idx === state.paraIndex);
      if (idx === state.paraIndex && shouldScroll) {
        p.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    els.seekRange.max = Math.max(0, totalParas - 1);
    els.seekRange.value = state.paraIndex;
    const pct = totalParas > 0 ? Math.round(((state.paraIndex + 1) / totalParas) * 100) : 0;
    els.currentPosLabel.textContent = `${totalParas ? state.paraIndex + 1 : 0} / ${totalParas}`;
    els.percentLabel.textContent = `%${pct}`;
    saveState();
  }

  function stopPlayback() {
    state.isPlaying = false;
    tts.stop();
    els.playBtn.textContent = "▶";
    els.statusText.textContent = "Duraklatıldı";
  }

  function startPlayback() {
    const ch = getCurrentChapter();
    if (!ch || !ch.paragraphs.length) return;

    state.isPlaying = true;
    els.playBtn.textContent = "⏸";
    els.statusText.textContent = "Okunuyor...";
    highlightActivePara(state.readerMode);

    const text = ch.paragraphs[state.paraIndex];
    tts.speakParagraph(text, () => {
      if (!state.isPlaying) return;
      if (state.paraIndex + 1 < ch.paragraphs.length) {
        state.paraIndex++;
        startPlayback();
      } else if (state.chapterIndex + 1 < state.book.chapters.length) {
        state.chapterIndex++;
        state.paraIndex = 0;
        renderBookUI();
        startPlayback();
      } else {
        stopPlayback();
        els.statusText.textContent = "Kitap bitti";
      }
    });
  }

  function setMode(readerMode) {
    state.readerMode = readerMode;
    els.playerView.classList.toggle("active", !readerMode);
    els.readerView.classList.toggle("active", readerMode);
    els.toggleViewBtn.textContent = readerMode ? "Oynatıcı" : "Metin Modu";
    if (readerMode) highlightActivePara(true);
  }

  // Olay dinleyicileri
  els.fileInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    stopPlayback();
    els.statusText.textContent = "Dosya işleniyor...";
    try {
      const parsed = await window.BookParser.parseFile(file);
      state.book = parsed;
      state.chapterIndex = 0;
      state.paraIndex = 0;
      renderBookUI();
      saveState();
      els.statusText.textContent = "Hazır";
    } catch (err) {
      els.statusText.textContent = "Hata";
      alert(err.message || "Dosya okunamadı.");
    }
  });

  els.playBtn.addEventListener("click", () => {
    if (!state.book) return;
    if (state.isPlaying) stopPlayback();
    else startPlayback();
  });

  els.rewBtn.addEventListener("click", () => {
    if (!state.book) return;
    state.paraIndex = Math.max(0, state.paraIndex - 1);
    if (state.isPlaying) startPlayback();
    else highlightActivePara(true);
  });

  els.fwdBtn.addEventListener("click", () => {
    const ch = getCurrentChapter();
    if (!ch) return;
    state.paraIndex = Math.min(ch.paragraphs.length - 1, state.paraIndex + 1);
    if (state.isPlaying) startPlayback();
    else highlightActivePara(true);
  });

  els.prevBtn.addEventListener("click", () => {
    if (!state.book || state.chapterIndex <= 0) return;
    state.chapterIndex--;
    state.paraIndex = 0;
    renderBookUI();
    if (state.isPlaying) startPlayback();
  });

  els.nextBtn.addEventListener("click", () => {
    if (!state.book || state.chapterIndex + 1 >= state.book.chapters.length) return;
    state.chapterIndex++;
    state.paraIndex = 0;
    renderBookUI();
    if (state.isPlaying) startPlayback();
  });

  els.seekRange.addEventListener("input", () => {
    state.paraIndex = Number(els.seekRange.value) || 0;
    highlightActivePara(false);
  });

  els.seekRange.addEventListener("change", () => {
    state.paraIndex = Number(els.seekRange.value) || 0;
    if (state.isPlaying) startPlayback();
    else highlightActivePara(true);
  });

  els.chapterSelect.addEventListener("change", () => {
    state.chapterIndex = Number(els.chapterSelect.value) || 0;
    state.paraIndex = 0;
    renderBookUI();
    if (state.isPlaying) startPlayback();
  });

  els.toggleViewBtn.addEventListener("click", () => setMode(!state.readerMode));

  els.toggleSettingsBtn.addEventListener("click", () => {
    els.settingsDrawer.classList.add("open");
    els.settingsDrawer.setAttribute("aria-hidden", "false");
  });

  els.closeSettingsBtn.addEventListener("click", () => {
    els.settingsDrawer.classList.remove("open");
    els.settingsDrawer.setAttribute("aria-hidden", "true");
  });

  els.rateSelect.addEventListener("change", () => {
    state.settings.rate = Number(els.rateSelect.value) || 1;
    applySettings();
    saveState();
    if (state.isPlaying) startPlayback();
  });

  els.voiceSelect.addEventListener("change", () => {
    state.settings.voiceURI = els.voiceSelect.value;
    applySettings();
    saveState();
    if (state.isPlaying) startPlayback();
  });

  els.sleepSelect.addEventListener("change", () => {
    if (state.sleepTimerId) {
      clearTimeout(state.sleepTimerId);
      state.sleepTimerId = null;
    }
    const mins = Number(els.sleepSelect.value) || 0;
    if (mins > 0) {
      state.sleepTimerId = setTimeout(() => {
        stopPlayback();
        els.statusText.textContent = "Uyku zamanlayıcısı durdurdu";
      }, mins * 60 * 1000);
      els.statusText.textContent = `Uyku: ${mins} dk`;
    }
  });

  els.themeSelect.addEventListener("change", () => {
    state.settings.theme = els.themeSelect.value;
    applySettings();
    saveState();
  });

  els.accentInput.addEventListener("input", () => {
    state.settings.accent = els.accentInput.value;
    applySettings();
    saveState();
  });

  els.blurToggle.addEventListener("change", () => {
    state.settings.blur = els.blurToggle.checked;
    applySettings();
    saveState();
  });

  els.waveformToggle.addEventListener("change", () => {
    state.settings.waveform = els.waveformToggle.checked;
    applySettings();
    saveState();
  });

  els.fontFamilySelect.addEventListener("change", () => {
    state.settings.fontFamily = els.fontFamilySelect.value;
    applySettings();
    saveState();
  });

  els.fontSizeRange.addEventListener("input", () => {
    state.settings.fontSize = Number(els.fontSizeRange.value) || 19;
    applySettings();
    saveState();
  });

  els.pauseRange.addEventListener("input", () => {
    state.settings.pauseMs = Number(els.pauseRange.value) || 0;
    applySettings();
    saveState();
  });

  tts.onError = (err) => {
    state.isPlaying = false;
    els.playBtn.textContent = "▶";
    els.statusText.textContent = "Ses hatası";
    console.error(err);
  };

  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }

  loadSettings();
  applySettings();
  populateVoices();
  renderBookUI();
})();
