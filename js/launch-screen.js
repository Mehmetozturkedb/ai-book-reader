(function () {
  "use strict";
  const KEY = "aiBookReaderLastLaunchDateV2";
  const PREVIEW = new URLSearchParams(window.location.search).has("previewLaunch");
  const VERSION = "v0.1.0";
  const fallback = [
    { text:"Bir kitap, insanın kendi içine açtığı sessiz bir penceredir.", author:"AI Book Reader" }
  ];
  function istanbulDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone:"Europe/Istanbul", year:"numeric", month:"2-digit", day:"2-digit"
    }).formatToParts(new Date());
    const value = Object.fromEntries(parts.map(part => [part.type,part.value]));
    return { iso:value.year+"-"+value.month+"-"+value.day,
      label:new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date()) };
  }
  function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function write(key,value) { try { localStorage.setItem(key,value); } catch (_) {} }
  function pickQuote(items,date) {
    const list = Array.isArray(items) && items.length ? items : fallback;
    const index = (Number(date.iso.replace(/-/g,"")) || 0) % list.length;
    const item = list[index];
    return { text:String(item.text || fallback[0].text), author:String(item.author || "Kaynağı belirtilmemiş") };
  }
  function show() {
    const date = istanbulDate();
    const seen = read(KEY) === date.iso;
    if (seen && !PREVIEW) {
      document.body.classList.remove("launch-pending");
      return;
    }
    const splash = document.createElement("section");
    splash.className = "launch-splash";
    splash.setAttribute("aria-label","AI Book Reader açılış ekranı");
    const content = document.createElement("div");
    content.className = "launch-content";
    const brand = document.createElement("div");
    brand.className = "launch-brand";
    const logo = document.createElement("img");
    logo.className = "launch-logo";
    logo.src = "assets/logos/launch-logo.svg";
    logo.alt = "Açık kitap ve mavi ayraç";
    const title = document.createElement("h1");
    title.className = "launch-app-name";
    title.textContent = "AI Book Reader";
    brand.append(logo,title);
    const dateCard = document.createElement("div");
    dateCard.className = "launch-date-card";
    const dateLabel = document.createElement("p");
    dateLabel.className = "launch-date-label";
    dateLabel.textContent = "Bugünün sayfası";
    const dateText = document.createElement("p");
    dateText.className = "launch-date-text";
    dateText.textContent = date.label;
    dateCard.append(dateLabel,dateText);
    const quoteBox = document.createElement("blockquote");
    quoteBox.className = "launch-quote";
    const quoteText = document.createElement("p");
    quoteText.className = "launch-quote-text";
    quoteText.textContent = "Bir kitap, insanın kendi içine açtığı sessiz bir penceredir.";
    const quoteAuthor = document.createElement("p");
    quoteAuthor.className = "launch-quote-author";
    quoteAuthor.textContent = "AI Book Reader";
    quoteBox.append(quoteText,quoteAuthor);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "launch-add-button";
    button.textContent = "Kitap ekle";
    button.addEventListener("click",function () {
      close();
      const input = document.getElementById("fileInput");
      if (input) input.click();
    });
    const footer = document.createElement("footer");
    footer.className = "launch-footer";
    const developer = document.createElement("p");
    developer.className = "launch-developer";
    developer.textContent = "Geliştirici: Mehmet Öztürk";
    const appName = document.createElement("strong");
    appName.textContent = "AI Book Reader";
    const version = document.createElement("small");
    version.className = "launch-version";
    version.textContent = VERSION;
    footer.append(developer,appName,version);
    content.append(brand,dateCard,quoteBox,button,footer);
    splash.append(content);
    document.body.append(splash);
    document.body.classList.remove("launch-pending");
    if (!PREVIEW) write(KEY,date.iso);
    function close() {
      if (!splash.isConnected) return;
      splash.classList.add("is-leaving");
      window.setTimeout(() => splash.remove(),450);
    }
    window.setTimeout(close,PREVIEW ? 18000 : 6200);
    fetch("assets/reading-quotes.json").then(response => {
      if (!response.ok) throw new Error("Quote list unavailable");
      return response.json();
    }).then(items => {
      if (!quoteBox.isConnected) return;
      const quote = pickQuote(items,date);
      quoteText.textContent = quote.text;
      quoteAuthor.textContent = quote.author;
    }).catch(() => {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",show,{once:true});
  else show();
})();