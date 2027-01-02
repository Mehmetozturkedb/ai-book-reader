(function() {
  "use strict";
  const HKEY = "aiBookReaderHolidayCalendarV1";
  const QKEY = "aiBookReaderLaunchQuoteV3";
  const OLD_QKEY = "aiBookReaderLaunchQuoteV2";
  const VERSION = "v0.1.0";
  const REQUEST_TIMEOUT = 4500;
  const fallbackQuotes = [
    "Her kitap, insanın kendine doğru çıktığı başka bir yolculuktur.",
    "Sayfalar çevrildikçe bazen dünya değil, insanın içi değişir.",
    "Bir cümle, yıllardır susan bir düşünceye ses olabilir.",
    "Kitapların kapısı sessiz açılır; ardında bambaşka dünyalar vardır.",
    "Okumak, başkasının kelimeleriyle kendi düşüncelerini keşfetmektir.",
    "Bir kitap bitince hikâye susar; insanda bıraktığı iz konuşmayı sürdürür.",
    "Kimi yolculuklar bir adımla, kimileri tek bir sayfayla başlar.",
    "İnsan bazen aradığı cevabı uzaklarda değil, bir kitabın satırlarında bulur.",
    "Her yeni sayfa, zihne açılan küçük bir penceredir.",
    "Kitaplar zamanı durdurmaz; ona başka anlamlar kazandırır.",
    "Bir kitabın en güzel yanı, kapandıktan sonra bile düşüncede açık kalmasıdır.",
    "Okumak, insanın kendi dünyasının sınırlarını sessizce genişletmesidir."
  ];
  function nextFallbackQuote(previous) {
    const oldText = previous && previous.text;
    const choices = fallbackQuotes.filter(text => text !== oldText);
    const text = choices[Math.floor(Math.random() * choices.length)] || fallbackQuotes[0];
    return {text:text,author:"",source:"Uygulama için özgün söz"};
  }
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
    const previous = read(QKEY) || read(OLD_QKEY);
    try {
      // Read a broad pool of actual author pages from Turkish Wikiquote.
      // Category membership makes the displayed page title a person/author,
      // rather than attributing a topic page's quotations to the topic itself.
      const url = "https://tr.wikiquote.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Kategori:Yazarlar&gcmtype=page&gcmlimit=500&prop=extracts&explaintext=1&format=json&origin=*";
      const data = await fetchJSON(url);
      const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
      const candidates = [];
      for (const page of pages) {
        const author = String(page.title || "").trim();
        const extract = String(page.extract || "");
        // Avoid category/topic labels and require a recognizable full name.
        if (!author || author.includes(":") || author.split(/\s+/).length < 2 || !extract) continue;
        const lines = extract.split(/\n+/)
          .filter(line => /^\s*\*/.test(line))
          .map(cleanQuoteLine)
          .filter(line => line.length >= 30 && line.length <= 240 && !/^https?:/i.test(line));
        for (const line of lines) {
          const quoteText = line.replace(/^[\\\"“‘]|[\\\"”’]$/g,"").trim();
          if (!quoteText || candidates.some(item => item.text === quoteText)) continue;
          candidates.push({text:quoteText,author,source:"Türkçe Vikisöz"});
        }
      }
      const fresh = candidates.filter(item => !(previous && previous.text === item.text));
      const pool = fresh.length ? fresh : candidates;
      if (pool.length) {
        const quote = pool[Math.floor(Math.random() * pool.length)];
        write(QKEY,quote);
        return quote;
      }
    } catch (_) {}
    // Never invent an author when the source is offline or has no verified quote.
    const quote = nextFallbackQuote(previous);
    write(QKEY,quote);
    return quote;
  }
  function render(element,quote,specialMessages,showAdd) {
    const progress = element.querySelector(".first-screen-import-progress");
    element.replaceChildren();
    element.classList.add("launch-content");
    const logo = document.createElement("img");
    logo.className = "launch-logo";
    logo.src = "assets/logos/launch-logo.svg";
    logo.alt = "AI Book Reader logosu";
    logo.decoding = "async";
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
    const quoteText = document.createElement("blockquote");
    quoteText.className = "launch-quote-text";
    quoteText.textContent = "“"+quote.text+"”";
    const quoteAuthor = document.createElement("p");
    quoteAuthor.className = "launch-quote-author";
    quoteBox.appendChild(quoteText);
    if (quote.author && String(quote.author).trim()) {
      quoteAuthor.textContent = "— "+String(quote.author).trim();
      quoteBox.appendChild(quoteAuthor);
    }
    element.appendChild(quoteBox);
    if (showAdd) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bookshelf-empty-add launch-add-button";
      button.textContent = "Kitap ekle";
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
    const date = dateTR();
    const SPLASH_KEY = "aiBookReaderLastLaunchDateV1";
    const shouldShowSplash = read(SPLASH_KEY) !== date.iso;
    let splash = null, inner = null;
    if (shouldShowSplash) {
      splash = document.createElement("div");
      inner = document.createElement("div");
      splash.className = "launch-splash";
      inner.className = "launch-content";
      splash.appendChild(inner);
      document.body.appendChild(splash);
      // Reveal the app only after the splash is in place, avoiding a startup flash.
      document.body.classList.remove("launch-pending");
      // Store only after the daily splash has actually been created.
      write(SPLASH_KEY,date.iso);
      const hideSplash = () => {
        if (!splash || !splash.isConnected) return;
        splash.classList.add("launch-splash-hidden");
        setTimeout(() => splash.remove(),450);
      };
      // Keep the splash visible slightly longer than the bounded quote request so the online result can paint before it closes.
      setTimeout(hideSplash,5200);
    } else {
      // On later launches today, reveal the app directly without a splash.
      document.body.classList.remove("launch-pending");
    }
    const cachedHolidays = read(HKEY);
    const state = {
      quote:nextFallbackQuote(read(QKEY) || read(OLD_QKEY)),
      holidays:cachedHolidays && cachedHolidays.year === date.year && Array.isArray(cachedHolidays.items) ? cachedHolidays.items : []
    };
    const list = document.getElementById("libraryList");
    let observer = null;
    function paint() {
      const specialMessages = messages(date,state.holidays);
      const empty = list && list.querySelector(".bookshelf-empty-state");
      const showAdd = !!(empty || document.body.classList.contains("bookshelf-empty-launch-active"));
      if (splash && splash.isConnected) render(inner,state.quote,specialMessages,showAdd);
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
    // Refresh the quote on every app start; the splash itself remains daily.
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