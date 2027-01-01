(function() {
  "use strict";
  const HKEY = "aiBookReaderHolidayCalendarV1";
  const QKEY = "aiBookReaderLaunchQuoteV3";
  const VERSION = "v0.1.0";
  const REQUEST_TIMEOUT = 4500;
  const fallbackQuote = {
    text: "Bir kitap, insanın kendi içine açtığı en sessiz penceredir.",
    author: "AI Book Reader"
  };
  const fixed = {
    "01-01":["Yılbaşı","Yeni yılınız kutlu olsun! Yeni yılın sağlık, huzur ve güzel başlangıçlar getirmesini dileriz."],
    "01-02":["Yeni yıl","Yeni yılın ilk günlerinde umutlarınızın tazelenmesi dileğiyle… Mutlu yıllar!"],
    "01-03":["Yeni yıl","Yeni yılınızın mutluluk, sağlık ve başarıyla geçmesini dileriz."],
    "01-04":["Yeni yıl","Yeni yılın güzellikleri ve umutları yıl boyunca sizinle olsun. Mutlu yıllar!"],
    "01-05":["Yeni yıl","Yeni yılın ilk günleri gibi tüm yılınız aydınlık ve güzel geçsin. Mutlu yıllar!"],
    "04-23":["23 Nisan Ulusal Egemenlik ve Çocuk Bayramı","23 Nisan Ulusal Egemenlik ve Çocuk Bayramımız kutlu olsun!"],
    "05-19":["Atatürk’ü Anma, Gençlik ve Spor Bayramı","19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramımız kutlu olsun!"],
    "08-30":["30 Ağustos Zafer Bayramı","30 Ağustos Zafer Bayramımız kutlu olsun. Kahramanlarımızı saygı ve minnetle anıyoruz."],
    "10-29":["29 Ekim Cumhuriyet Bayramı","Cumhuriyet Bayramımız kutlu olsun! Cumhuriyetimizin kurucusu Gazi Mustafa Kemal Atatürk’ü saygıyla anıyoruz."]
  };
  function dateTR() {
    const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const value = key => parts.find(item => item.type === key).value;
    return {year:value("year"),iso:value("year")+"-"+value("month")+"-"+value("day"),md:value("month")+"-"+value("day")};
  }
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (_) { return null; } }
  function write(key,value) { try { localStorage.setItem(key,JSON.stringify(value)); } catch (_) {} }
  async function fetchJSON(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),REQUEST_TIMEOUT);
    try {
      const response = await fetch(url,{cache:"no-store",signal:controller.signal});
      if (!response.ok) throw new Error("HTTP "+response.status);
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  async function holidays(year) {
    const cached = read(HKEY);
    if (cached && cached.year === year && Array.isArray(cached.items)) return cached.items;
    const data = await fetchJSON("https://api.astra-dev.com.tr/api/resmi-tatiller?yil="+year);
    const items = Array.isArray(data.tatiller) ? data.tatiller : [];
    write(HKEY,{year,items});
    return items;
  }
  function messages(date,items) {
    const output = [], fixedMessage = fixed[date.md];
    if (fixedMessage) output.push(fixedMessage);
    if (date.md >= "01-02" && date.md <= "01-05" && !output.length) output.push(["Yeni yıl","Yeni yılınız kutlu olsun!"]);
    for (const holiday of items.filter(item => item && item.tarih === date.iso)) {
      const name = String(holiday.isim || "");
      if (/kurban|adha|sacrifice/i.test(name)) {
        if (!output.some(item => item[0] === "Kurban Bayramı")) output.push(["Kurban Bayramı","Kurban Bayramınız mübarek olsun. Bayramın sağlık, bereket, dayanışma ve huzur getirmesini dileriz."]);
      } else if (/ramazan|fitr/i.test(name)) {
        if (!output.some(item => item[0] === "Ramazan Bayramı")) output.push(["Ramazan Bayramı","Ramazan Bayramınız mübarek olsun. Sevdiklerinizle huzur ve mutluluk dolu bir bayram geçirmenizi dileriz."]);
      } else if (name && !output.some(item => item[0] === name)) output.push([name,name+" kutlu olsun. Bu anlamlı günün ülkemize güzellikler getirmesini dileriz."]);
    }
    return output;
  }
  function cleanQuoteLine(value) {
    return String(value || "").replace(/^[*#\s]+/,"").replace(/\[[^\]]+\]/g,"").replace(/\s+/g," ").trim();
  }
  async function fetchBookQuote() {
    const previous = read(QKEY);
    try {
      const search = await fetchJSON("https://tr.wikiquote.org/w/api.php?action=query&list=search&srsearch=kitap%20okumak&srnamespace=0&srlimit=30&format=json&origin=*");
      const trustedAuthors = ["Nazım Hikmet","Yaşar Kemal","Sabahattin Ali","Sait Faik Abasıyanık","Cemil Meriç","Montaigne","Franz Kafka","Virginia Woolf","Jorge Luis Borges","Fyodor Dostoyevski","Maksim Gorki","Cicero"];
      const pages = search && search.query && Array.isArray(search.query.search) ? search.query.search : [];
      const trustedPages = pages.filter(page => trustedAuthors.some(author => String(page.title || "").trim().toLocaleLowerCase("tr") === author.toLocaleLowerCase("tr")));
      if (!trustedPages.length) throw new Error("Güvenilir yazar sayfası bulunamadı");
      const shuffled = trustedPages.slice().sort(() => Math.random() - 0.5);
      for (const page of shuffled) {
        if (previous && previous.title === page.title) continue;
        const detail = await fetchJSON("https://tr.wikiquote.org/w/api.php?action=query&prop=extracts&explaintext=1&titles="+encodeURIComponent(page.title)+"&format=json&origin=*");
        const records = detail && detail.query && detail.query.pages ? Object.values(detail.query.pages) : [];
        const extract = records[0] && records[0].extract ? records[0].extract : "";
        // Wikiquote pages contain introductions as well as quotations. Only
        // consider list items, which are the page's quote entries, not prose.
        const lines = extract.split(/\n+/)
          .filter(line => /^\s*\*/.test(line))
          .map(cleanQuoteLine)
          .filter(line => line.length >= 30 && line.length <= 240 && !/^https?:/i.test(line));
        const candidate = lines.find(line => /[“”‘’"']/u.test(line));
        if (candidate) {
          const quote = {text:candidate.replace(/^["“‘]|["”’]$/g,"").trim(),author:page.title,source:"Türkçe Vikisöz"};
          if (quote.text && !(previous && previous.text === quote.text)) {
            write(QKEY,quote);
            return quote;
          }
        }
      }
    } catch (_) {}
    return previous && previous.text && previous.author ? previous : fallbackQuote;
  }
  function render(element,quote,specialMessages,showAdd) {
    const progress = element.querySelector(".first-screen-import-progress");
    element.replaceChildren();
    element.classList.add("launch-content");
    const logo = document.createElement("img");
    logo.className = "launch-logo";
    logo.src = "assets/icons/app-icon.svg";
    logo.alt = "AI Book Reader logosu";
    element.appendChild(logo);
    const name = document.createElement("h1");
    name.className = "launch-app-name";
    name.textContent = "AI Book Reader";
    element.appendChild(name);
    if (specialMessages.length) {
      const box = document.createElement("section");
      box.className = "launch-special";
      box.setAttribute("aria-label","Günün anlam ve önemi");
      specialMessages.forEach(([heading,message]) => {
        const title = document.createElement("h2");
        title.className = "launch-special-title";
        title.textContent = heading;
        const paragraph = document.createElement("p");
        paragraph.className = "launch-special-message";
        paragraph.textContent = message;
        box.append(title,paragraph);
      });
      element.appendChild(box);
    }
    const quoteBox = document.createElement("section");
    quoteBox.className = "launch-quote";
    quoteBox.setAttribute("aria-label","Kitap ve okuma üzerine söz");
    const quoteLabel = document.createElement("span");
    quoteLabel.className = "launch-section-label";
    quoteLabel.textContent = "Kitaplardan bir söz";
    const quoteText = document.createElement("blockquote");
    quoteText.className = "launch-quote-text";
    quoteText.textContent = "“"+quote.text+"”";
    const quoteAuthor = document.createElement("p");
    quoteAuthor.className = "launch-quote-author";
    quoteAuthor.textContent = "— "+(quote.author || "Kaynak belirtilmedi");
    quoteBox.append(quoteLabel,quoteText,quoteAuthor);
    element.appendChild(quoteBox);
    if (showAdd) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bookshelf-empty-add launch-add-button";
      button.textContent = "Dosya ekle";
      button.addEventListener("click",() => {
        const nativeButton = document.getElementById("folderImportBtn");
        const directoryInput = document.getElementById("folderImportInput");
        const fileInput = document.getElementById("fileInput");
        if (window.NativeFolderImport && window.NativeFolderImport.pickFolder && nativeButton) nativeButton.click();
        else if (directoryInput) directoryInput.click();
        else if (fileInput) fileInput.click();
      });
      element.appendChild(button);
    }
    const footer = document.createElement("footer");
    footer.className = "launch-footer";
    const developer = document.createElement("p");
    developer.textContent = "Geliştirici: Mehmet Öztürk";
    const footerName = document.createElement("strong");
    footerName.textContent = "AI Book Reader";
    const version = document.createElement("small");
    version.textContent = VERSION;
    footer.append(developer,footerName,version);
    element.appendChild(footer);
    if (progress) {
      const addButton = element.querySelector(".launch-add-button");
      if (addButton) addButton.insertAdjacentElement("afterend",progress);
      else element.appendChild(progress);
    }
  }
  function start() {
    const splash = document.createElement("div"), inner = document.createElement("div");
    splash.className = "launch-splash";
    inner.className = "launch-content";
    splash.appendChild(inner);
    document.body.appendChild(splash);
    const hideSplash = () => {
      splash.classList.add("launch-splash-hidden");
      setTimeout(() => splash.remove(),450);
    };
    setTimeout(hideSplash,3200);
    const date = dateTR(), cachedHolidays = read(HKEY);
    const state = {
      quote:fallbackQuote,
      holidays:cachedHolidays && cachedHolidays.year === date.year && Array.isArray(cachedHolidays.items) ? cachedHolidays.items : []
    };
    const list = document.getElementById("libraryList");
    let observer = null;
    function paint() {
      const specialMessages = messages(date,state.holidays);
      const empty = list && list.querySelector(".bookshelf-empty-state");
      const showAdd = !!(empty || document.body.classList.contains("bookshelf-empty-launch-active"));
      if (splash.isConnected) render(inner,state.quote,specialMessages,showAdd);
      if (empty) render(empty,state.quote,specialMessages,true);
    }
    paint();
    const currentEmpty = list && list.querySelector(".bookshelf-empty-state");
    if (!currentEmpty && list) {
      observer = new MutationObserver(() => {
        const node = list.querySelector(".bookshelf-empty-state");
        if (node) {
          paint();
          observer.disconnect();
          observer = null;
        }
      });
      observer.observe(list,{childList:true,subtree:true});
      setTimeout(() => {
        if (observer) { observer.disconnect(); observer = null; }
      },12000);
    }
    fetchBookQuote().then(quote => { state.quote = quote; paint(); });
    holidays(date.year).then(items => { state.holidays = items; paint(); }).catch(() => {
      const cached = read(HKEY);
      state.holidays = cached && Array.isArray(cached.items) ? cached.items : [];
      paint();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();