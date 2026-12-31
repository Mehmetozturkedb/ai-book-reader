(function () {
  "use strict";
  const panel = document.getElementById("libraryPanel");
  const list = document.getElementById("libraryList");
  if (!panel || !list || panel.dataset.moonInterfaceReady) return;
  panel.dataset.moonInterfaceReady = "true";
  panel.classList.add("moon-fullscreen-library");
  const $ = (id) => document.getElementById(id);
  const genreSelect = $("bookshelfGenreFilter");
  const oldToolbar = panel.querySelector(".bookshelf-toolbar");
  const oldHint = panel.querySelector(".bookshelf-hint");
  const heading = panel.querySelector(".library-heading");
  const note = panel.querySelector(".library-note");
  if (oldToolbar) oldToolbar.classList.add("bookshelf-settings-source");
  if (oldHint) oldHint.classList.add("bookshelf-settings-source");
  if (heading) heading.hidden = true;
  if (note) note.hidden = true;

  const top = document.createElement("header");
  top.className = "moon-topbar";
  top.innerHTML = '<div class="moon-top-left"><button type="button" id="moonDrawerBtn" class="moon-icon-btn" aria-label="Gezinme menüsü">☰</button><button type="button" id="moonCategoryBtn" class="moon-category-trigger"><span id="moonCategoryLabel">Bütün kitaplar</span><span aria-hidden="true">⌄</span></button></div><div class="moon-top-actions"><button type="button" id="moonSearchBtn" class="moon-icon-btn" aria-label="Ara">⌕</button><button type="button" id="moonFilterBtn" class="moon-icon-btn" aria-label="Filtrele">▽</button><button type="button" id="moonMoreBtn" class="moon-icon-btn" aria-label="Diğer işlemler">⋮</button></div>';
  panel.insertBefore(top, panel.firstChild);

  const search = document.createElement("section");
  search.className = "moon-search-panel";
  search.hidden = true;
  search.innerHTML = '<div class="moon-search-row"><button type="button" class="moon-icon-btn" id="moonSearchBack" aria-label="Geri">☰</button><input id="moonSearchInput" type="search" placeholder="Kitap adı veya yazar ara…" autocomplete="off"><button type="button" class="moon-icon-btn" id="moonSearchClose" aria-label="Kapat">×</button><button type="button" class="moon-icon-btn" id="moonSearchFilter" aria-label="Filtre">▽</button></div><div id="moonSearchHistory" class="moon-search-history"></div>';
  top.insertAdjacentElement("afterend", search);

  const controls = document.createElement("div");
  controls.className = "moon-library-controls";
  controls.innerHTML = '<div class="moon-control-left"><div class="moon-genre-menu" id="moonGenreMenu" hidden><div class="moon-genre-left" id="moonGenreOptions"></div><div class="moon-genre-right" id="moonFolderDetails"><strong>Depolama Klasörü</strong><span>Kitaplar klasörlerine göre listelenir.</span></div></div></div><span class="moon-library-count" id="moonLibraryCount"></span>';
  search.insertAdjacentElement("afterend", controls);

  const drawer = document.createElement("div");
  drawer.className = "moon-drawer-backdrop";
  drawer.id = "moonDrawerBackdrop";
  drawer.hidden = true;
  drawer.innerHTML = '<aside class="moon-drawer" role="dialog" aria-modal="true" aria-label="Kitaplık menüsü"><div class="moon-drawer-banner"><span>☾ ✦</span><strong>AI Book Reader</strong></div><nav class="moon-drawer-main"><button data-drawer="recent">◷　Son liste</button><button class="active" data-drawer="library">▣　Kitaplığım <span>›</span></button><button data-drawer="files">▤　Dosyalar</button><button data-drawer="net">◎　Net Kütüphanesi</button><button data-drawer="bookmarks">🔖　Yer imleri</button></nav><div class="moon-drawer-bottom"><button data-drawer="options">⚙　Seçenekler</button><button data-drawer="about">ⓘ　Hakkında</button><button data-drawer="theme">☼　Gündüz Teması</button><button data-drawer="exit">↪　Çıkış</button></div></aside>';
  panel.appendChild(drawer);

  const categoryMenu = controls.querySelector("#moonGenreMenu");
  const categoryOptions = controls.querySelector("#moonGenreOptions");
  const folderDetails = controls.querySelector("#moonFolderDetails");
  const filter = document.createElement("div");
  filter.className = "moon-filter-backdrop";
  filter.id = "moonFilterBackdrop";
  filter.hidden = true;
  filter.innerHTML = '<section class="moon-filter-dialog" role="dialog" aria-modal="true" aria-labelledby="moonFilterTitle"><div class="moon-filter-heading"><h3 id="moonFilterTitle">Filtrele ve sırala</h3><button type="button" id="moonFilterClose" aria-label="Kapat">×</button></div><div class="moon-filter-section"><strong>Şuna göre sırala</strong><div class="moon-filter-sort"><label><input type="radio" name="moonSort" value="title"> Kitap Adı</label><label><input type="radio" name="moonSort" value="author"> Yazar</label><label><input type="radio" name="moonSort" value="date" checked> İçe Aktarma Zamanı</label><label><input type="radio" name="moonSort" value="folder"> Depolama Klasörü</label><label><input type="radio" name="moonSort" value="recent"> Son liste</label></div></div><div class="moon-filter-section"><strong>Okuma süzgeci</strong><div class="moon-filter-sort"><label><input type="checkbox" id="moonUnread" checked> Okunmamış</label><label><input type="checkbox" id="moonReading" checked> Okunan</label><label><input type="checkbox" id="moonFinished" checked> Bitirilen</label></div></div><div class="moon-filter-section"><strong>Düzen</strong><div class="moon-layout-options"><button type="button" data-layout="list">☰ Liste</button><button type="button" data-layout="grid">▦ Izgara</button><button type="button" data-layout="shelf" class="active">▤ Raf</button></div></div><div class="moon-filter-section"><label class="moon-filetype-label">Dosya türü<select id="moonFileType"><option value="all">Tümü</option><option value="pdf">PDF</option><option value="epub">EPUB</option><option value="txt">TXT</option></select></label></div><div class="moon-filter-footer"><button type="button" id="moonFilterClear">Temizle</button><button type="button" id="moonFilterApply">Uygula</button></div></section>';
  panel.appendChild(filter);

  const more = document.createElement("div");
  more.className = "moon-more-menu";
  more.id = "moonMoreMenu";
  more.hidden = true;
  more.innerHTML = '<button data-more="import">Kitapları içe aktar</button><button data-more="default-cover">Set default cover</button><button data-more="rebuild">Rebuild book covers</button><button data-more="random">Rasgele bir kitap aç</button><button data-more="select">Tümünü seç</button><button data-more="cloud-up">Buluta senkronize et</button><button data-more="cloud-down">Buluttan senkronize et</button>';
  top.appendChild(more);

  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "moon-fab";
  fab.id = "moonFab";
  fab.setAttribute("aria-label", "Kitap ekle");
  fab.textContent = "▤";
  panel.appendChild(fab);

  let activeCategory = null;
  let activeCategoryValue = "";
  let activeFolderPath = "";
  function allCards() { return Array.from(list.querySelectorAll(".moon-book-card")); }
  function selectedCategory() { return genreSelect ? genreSelect.value : "all"; }
  function closeMenus() { categoryMenu.hidden = true; more.hidden = true; }
  function updateCount() {
    const cards = allCards();
    const visible = cards.filter((card) => !card.hidden);
    const node = $("moonLibraryCount");
    if (node) node.textContent = visible.length + " / " + cards.length + " kitap";
  }
  function folderPath(card) {
    let raw = (card.dataset.filePath || "").split(String.fromCharCode(92)).join("/");
    while (raw.startsWith("/")) raw = raw.slice(1);
    while (raw.endsWith("/")) raw = raw.slice(0, -1);
    if (!raw) return "Cihaz kitaplığı";
    const parts = raw.split("/").filter(Boolean);
    if (parts.length > 1) parts.pop();
    return parts.join("/") || "Cihaz kitaplığı";
  }
  function categoryLabel() {
    const option = genreSelect && genreSelect.options[genreSelect.selectedIndex];
    $("moonCategoryLabel").textContent = option ? option.textContent : "Bütün kitaplar";
  }
  function syncCategories() {
    if (!genreSelect) return;
    categoryOptions.replaceChildren();
    const entries = [
      ["all", "Bütün kitaplar"], ["favorites", "Favorilerim"], ["series", "Dizi"],
      ["author", "Yazara göre"], ["tag", "Etikete göre"], ["folder", "Depolama Klasörü"], ["rating", "Derecelendirmeler"]
    ];
    entries.forEach(([value, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label + (value === "folder" ? "　›" : "");
      button.className = (selectedCategory() === value || activeCategory === value || (value === "folder" && selectedCategory() !== "all" && !entries.some((entry) => entry[0] === selectedCategory()))) ? "active" : "";
      button.addEventListener("click", () => {
        if (value === "folder") {
          activeCategory = "folder";
          folderDetails.replaceChildren();
          const title = document.createElement("strong"); title.textContent = "Depolama Klasörü";
          folderDetails.appendChild(title);
          const groups = new Map();
          allCards().forEach((card) => {
            const path = folderPath(card);
            groups.set(path, (groups.get(path) || 0) + 1);
          });
          Array.from(groups.entries()).sort((a,b)=>a[0].localeCompare(b[0],"tr")).forEach(([path,count]) => {
            const item = document.createElement("button"); item.type = "button";
            const name = document.createElement("strong"); name.textContent = path.split("/").pop() || path;
            const meta = document.createElement("span"); meta.textContent = path + " · " + count + " kitap";
            item.append(name,meta);
            item.addEventListener("click",()=>{ genreSelect.value="all"; activeCategory="folder"; activeFolderPath=path; filterCards(); categoryMenu.hidden=true; $("moonCategoryLabel").textContent=name.textContent; });
            folderDetails.appendChild(item);
          });
          return;
        }
        activeFolderPath = "";
        if (["series", "author", "tag"].includes(value)) {
          activeCategory = value;
          activeCategoryValue = "";
          genreSelect.value = "all";
          const field = value === "series" ? "series" : value === "author" ? "author" : "genre";
          const headingText = value === "series" ? "Diziler" : value === "author" ? "Yazarlar" : "Etiketler";
          folderDetails.replaceChildren();
          const heading = document.createElement("strong");
          heading.textContent = headingText;
          const hint = document.createElement("span");
          hint.textContent = "Görüntülemek istediğiniz grubu seçin.";
          folderDetails.append(heading, hint);
          const groups = new Map();
          allCards().forEach((card) => {
            const name = (card.dataset[field] || "").trim();
            if (name) groups.set(name, (groups.get(name) || 0) + 1);
          });
          Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], "tr")).forEach(([name, count]) => {
            const item = document.createElement("button");
            item.type = "button";
            const label = document.createElement("strong");
            label.textContent = name;
            const meta = document.createElement("span");
            meta.textContent = count + " kitap";
            item.append(label, meta);
            item.addEventListener("click", () => {
              activeCategory = value;
              activeCategoryValue = name;
              filterCards();
              categoryMenu.hidden = true;
              $("moonCategoryLabel").textContent = headingText + " · " + name;
            });
            folderDetails.appendChild(item);
          });
          if (!groups.size) {
            const empty = document.createElement("span");
            empty.textContent = "Henüz gruplandırılabilecek kitap bulunmuyor.";
            folderDetails.appendChild(empty);
          }
          return;
        }
        if (["favorites", "rating"].includes(value)) {
          activeCategory = value;
          activeCategoryValue = "";
          genreSelect.value = "all";
          filterCards();
        } else {
          activeCategory = value === "all" ? null : "genre";
          activeCategoryValue = "";
          genreSelect.value = value;
          genreSelect.dispatchEvent(new Event("change",{bubbles:true}));
        }
        categoryMenu.hidden = true;
        categoryLabel(); syncCategories();
      });
      categoryOptions.appendChild(button);
    });
    Array.from(genreSelect.options).filter((option)=>option.value!=="all"&&option.value!=="read").forEach((option)=>{
      const button=document.createElement("button");button.type="button";button.textContent=option.textContent;
      button.addEventListener("click",()=>{genreSelect.value=option.value;genreSelect.dispatchEvent(new Event("change",{bubbles:true}));categoryMenu.hidden=true;categoryLabel();syncCategories();});
      categoryOptions.appendChild(button);
    });
    categoryLabel();
    folderDetails.replaceChildren();
    const title=document.createElement("strong");title.textContent="Depolama Klasörü";folderDetails.appendChild(title);
    const hint=document.createElement("span");hint.textContent="Bir klasör seçerek yalnızca o klasördeki kitapları görüntüleyin.";folderDetails.appendChild(hint);
    const folderCounts = new Map();
    allCards().forEach((card)=>{
      const path = folderPath(card);
      folderCounts.set(path, (folderCounts.get(path) || 0) + 1);
    });
    Array.from(folderCounts.entries()).sort((a,b)=>a[0].localeCompare(b[0],"tr")).forEach(([path,total])=>{
      const row=document.createElement("button");row.type="button";row.className="moon-folder-summary";
      const name=document.createElement("strong");name.textContent=path.split("/").pop()||path;
      const count=document.createElement("span");count.textContent=total+" kitap";
      const full=document.createElement("small");full.textContent=path;
      row.append(name,count,full);
      row.addEventListener("click",()=>{activeCategory="folder";activeFolderPath=path;genreSelect.value="all";filterCards();categoryMenu.hidden=true;$("moonCategoryLabel").textContent=name.textContent;});
      folderDetails.appendChild(row);
    });
  }
  function readStates() {
    return { unread:$("moonUnread").checked, reading:$("moonReading").checked, finished:$("moonFinished").checked };
  }
  function filterCards(kind, value) {
    const states=readStates();
    const type=$("moonFileType").value;
    allCards().forEach((card)=>{
      const state=card.dataset.readState||"unread";
      const ext=(card.dataset.fileName||"").split(".").pop().toLowerCase();
      let ok=Boolean(states[state]) && (type==="all"||type===ext);
      if(activeCategory==="folder") ok=ok&&folderPath(card)===activeFolderPath;
      if(activeCategory==="favorites") ok=ok&&card.dataset.pinned==="true";
      if(activeCategory==="series") ok=ok&&Boolean(card.dataset.series)&&(!activeCategoryValue||card.dataset.series===activeCategoryValue);
      if(activeCategory==="author") ok=ok&&Boolean(card.dataset.author)&&(!activeCategoryValue||card.dataset.author===activeCategoryValue);
      if(activeCategory==="tag") ok=ok&&Boolean(card.dataset.genre)&&(!activeCategoryValue||card.dataset.genre===activeCategoryValue);
      if(activeCategory==="rating") ok=ok&&Number(card.dataset.rating||0)>0;
      if(activeCategory==="genre" && selectedCategory()!=="all") ok=ok&&card.dataset.genre===selectedCategory();
      if(selectedCategory()==="read") ok=ok&&state!=="unread";
      const q=($("moonSearchInput")&&$("moonSearchInput").value||"").trim().toLocaleLowerCase("tr-TR");
      if(q) ok=ok&&((card.dataset.bookTitle||"")+" "+(card.dataset.author||"")).toLocaleLowerCase("tr-TR").includes(q);
      card.hidden=!ok;
    });
    updateCount();
  }
  function applyFilters() {
    const sort=filter.querySelector('input[name="moonSort"]:checked').value;
    const cards=allCards();
    const sorted=cards.slice().sort((a,b)=>{
      if(a.dataset.pinned!==b.dataset.pinned) return a.dataset.pinned==="true"?-1:1;
      if(sort==="author") return (a.dataset.author||"").localeCompare(b.dataset.author||"","tr");
      if(sort==="folder") return folderPath(a).localeCompare(folderPath(b),"tr");
      if(sort==="recent") return Number(b.dataset.lastRead||b.dataset.addedAt||0)-Number(a.dataset.lastRead||a.dataset.addedAt||0);
      if(sort==="title") return (a.dataset.bookTitle||"").localeCompare(b.dataset.bookTitle||"","tr");
      return Number(b.dataset.addedAt||0)-Number(a.dataset.addedAt||0);
    });
    const fragment=document.createDocumentFragment();
    const shelfCount=Math.ceil(sorted.length/4);
    const shelves=Array.from({length:shelfCount},(_,index)=>{
      const row=document.createElement("section");
      row.className="bookshelf-shelf shelf-row";
      row.setAttribute("role","group");
      row.setAttribute("aria-label","Kitap rafı "+(index+1));
      fragment.appendChild(row);
      return row;
    });
    sorted.forEach((card,index)=>shelves[Math.floor(index/4)].appendChild(card));
    list.replaceChildren(fragment);
    filterCards();
  }
  function decorate() {
    allCards().forEach((card)=>{
      card.classList.add("moon-book-card");
      const cover=card.querySelector(".book-card-cover-image,.book-card-cover-fallback");
      if(cover) cover.classList.add(cover.tagName==="IMG"?"moon-book-cover-image":"moon-book-cover-fallback");
    });
    syncCategories();
    filterCards();
  }
  function searchHistory() {
    try { return JSON.parse(localStorage.getItem("aiBookReaderSearchHistory")||"[]").slice(0,8); } catch (_) { return []; }
  }
  function saveSearch(value) {
    if(!value.trim()) return;
    const next=[value,...searchHistory().filter((item)=>item!==value)].slice(0,8);
    try { localStorage.setItem("aiBookReaderSearchHistory",JSON.stringify(next)); } catch (_) {}
  }
  function renderSearchHistory() {
    const node=$("moonSearchHistory");node.replaceChildren();
    searchHistory().forEach((term)=>{
      const button=document.createElement("button");button.type="button";button.textContent="◷　"+term;
      button.addEventListener("click",()=>{$("moonSearchInput").value=term;filterCards();});
      node.appendChild(button);
    });
  }
  $("moonDrawerBtn").addEventListener("click",()=>{drawer.hidden=false;});
  drawer.addEventListener("click",(event)=>{
    if(event.target===drawer){drawer.hidden=true;return;}
    const button=event.target.closest("[data-drawer]");if(!button)return;
    drawer.hidden=true;
    const action=button.dataset.drawer;
    if(action==="files") $("folderImportBtn").click();
    else if(action==="options") $("toggleSettingsBtn").click();
    else if(action==="net") window.alert("Net Kütüphanesi için şu anda ücretsiz ve güvenilir bir katalog bağlantısı tanımlı değil. Cihaz kitaplığınız çevrimdışı kullanılabilir.");
    else if(action==="bookmarks") {panel.hidden=true;$("toggleViewBtn").click();$("bookmarkList").scrollIntoView({behavior:"smooth",block:"start"});}
    else if(action==="theme") {document.body.classList.toggle("theme-light");}
    else if(action==="about") window.alert("AI Book Reader · PDF, EPUB ve TXT kitaplar için cihaz içi okuyucu.");
    else if(action==="exit") {if(window.Capacitor&&window.Capacitor.App&&window.Capacitor.App.exitApp)window.Capacitor.App.exitApp();else panel.hidden=true;}
    else if(action==="recent") {filter.querySelector('input[name="moonSort"][value="recent"]').checked=true;applyFilters();}
  });
  $("moonCategoryBtn").addEventListener("click",()=>{more.hidden=true;syncCategories();categoryMenu.hidden=!categoryMenu.hidden;});
  $("moonFilterBtn").addEventListener("click",()=>{closeMenus();filter.hidden=false;});
  $("moonSearchFilter").addEventListener("click",()=>{search.hidden=true;filter.hidden=false;});
  $("moonFilterClose").addEventListener("click",()=>{filter.hidden=true;});
  filter.addEventListener("click",(event)=>{if(event.target===filter)filter.hidden=true;});
  $("moonFilterApply").addEventListener("click",()=>{applyFilters();filter.hidden=true;});
  $("moonFilterClear").addEventListener("click",()=>{
    ["moonUnread","moonReading","moonFinished"].forEach((id)=>$(id).checked=true);
    $("moonFileType").value="all";
    filter.querySelector('input[name="moonSort"][value="date"]').checked=true;
    applyFilters();
  });
  filter.querySelectorAll("[data-layout]").forEach((button)=>button.addEventListener("click",()=>{
    filter.querySelectorAll("[data-layout]").forEach((item)=>item.classList.toggle("active",item===button));
    panel.dataset.bookshelfLayout=button.dataset.layout;
  }));
  $("moonMoreBtn").addEventListener("click",()=>{categoryMenu.hidden=true;more.hidden=!more.hidden;});
  more.addEventListener("click",(event)=>{
    const button=event.target.closest("[data-more]");if(!button)return;
    more.hidden=true;
    const action=button.dataset.more;
    if(action==="import") $("folderImportBtn").click();
    else if(action==="default-cover") window.alert("Varsayılan kitap kapağı seçimi henüz uygulanmadı. Kitapların mevcut PDF/EPUB kapakları korunuyor.");
    else if(action==="rebuild") window.alert("Kapakları yeniden oluşturma işlemi henüz uygulanmadı. Mevcut kapaklar ve IndexedDB kayıtları korunuyor.");
    else if(action==="random") {const cards=allCards().filter((card)=>!card.hidden);if(cards.length)cards[Math.floor(Math.random()*cards.length)].click();}
    else if(action==="select") {allCards().forEach((card)=>card.classList.add("moon-selected"));}
    else window.alert("Bulut eşitleme şu anda etkin değil. Kitaplar cihazdaki IndexedDB kitaplığında saklanır.");
  });
  $("moonFab").addEventListener("click",()=>$("fileInput").click());
  $("moonSearchBtn").addEventListener("click",()=>{search.hidden=false;top.classList.add("moon-search-active");renderSearchHistory();$("moonSearchInput").focus();});
  $("moonSearchClose").addEventListener("click",()=>{search.hidden=true;top.classList.remove("moon-search-active");$("moonSearchInput").value="";filterCards();});
  $("moonSearchBack").addEventListener("click",()=>{search.hidden=true;top.classList.remove("moon-search-active");drawer.hidden=false;});
  $("moonSearchInput").addEventListener("input",()=>filterCards());
  $("moonSearchInput").addEventListener("change",()=>saveSearch($("moonSearchInput").value));
  $("moonSearchHistory").addEventListener("click",(event)=>{const button=event.target.closest("button");if(button)saveSearch(button.textContent.replace(/^◷　/,""));});
  document.addEventListener("keydown",(event)=>{if(event.key==="Escape"){drawer.hidden=true;filter.hidden=true;search.hidden=true;top.classList.remove("moon-search-active");closeMenus();}});
  if(genreSelect)genreSelect.addEventListener("change",()=>{activeCategory=genreSelect.value==="all"||genreSelect.value==="read"?null:"genre";activeFolderPath="";categoryLabel();syncCategories();filterCards();});
  // Keep the bookshelf controls visible on entry, hide them while scrolling
  // down, and restore them as soon as the user scrolls back up.
  panel.classList.remove("moon-controls-hidden", "moon-topbar-hidden");
  let lastBookshelfScrollTop = list.scrollTop || 0;
  let scrollDirectionReady = false;
  list.addEventListener("scroll", () => {
    const currentTop = Math.max(0, list.scrollTop || 0);
    const delta = currentTop - lastBookshelfScrollTop;
    if (currentTop <= 4) {
      panel.classList.remove("moon-controls-hidden");
      scrollDirectionReady = true;
    } else if (Math.abs(delta) >= 3) {
      if (delta > 0) panel.classList.add("moon-controls-hidden");
      else panel.classList.remove("moon-controls-hidden");
      scrollDirectionReady = true;
    }
    lastBookshelfScrollTop = currentTop;
  }, { passive: true });
  // Hide the bookshelf top buttons while moving down through the shelves;
  // reveal them again when the user scrolls back toward the top.
  let lastShelfScrollTop = list.scrollTop;
  function showShelfTopbar() {
    panel.classList.remove("moon-topbar-hidden", "moon-controls-hidden");
  }
  list.addEventListener("scroll", () => {
    const currentTop = list.scrollTop;
    const delta = currentTop - lastShelfScrollTop;
    if (currentTop <= 2 || delta < -4) {
      showShelfTopbar();
    } else if (delta > 4) {
      panel.classList.add("moon-topbar-hidden");
    }
    lastShelfScrollTop = currentTop;
  }, { passive: true });
  // Every time the bookshelf is opened again, start with its controls visible.
  const visibilityObserver = new MutationObserver(() => {
    if (!panel.hidden) {
      showShelfTopbar();
      lastShelfScrollTop = list.scrollTop;
    }
  });
  visibilityObserver.observe(panel, { attributes: true, attributeFilter: ["hidden"] });

  const observer=new MutationObserver(()=>{decorate();});
  observer.observe(list,{childList:true,subtree:true});
  decorate();
})();