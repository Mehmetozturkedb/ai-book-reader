(function () {
  "use strict";
  const STYLE_KEY = "aiBookReaderPaperStyle";
  const IMAGE_KEY = "aiBookReaderPaperImage";
  const allowedStyles = ["default", "cream", "classic", "gray", "sage", "night"];
  const $ = (id) => document.getElementById(id);

  function read(key, fallback) {
    try { return localStorage.getItem(key) || fallback; }
    catch (_) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); return true; }
    catch (_) { return false; }
  }
  function apply() {
    const reader = $("readerContent");
    const select = $("readerPaperStyle");
    if (!reader || !select) return;
    const style = allowedStyles.includes(select.value) ? select.value : "default";
    reader.dataset.paperStyle = style;
    const image = read(IMAGE_KEY, "");
    if (/^data:image\\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image)) {
      reader.style.backgroundImage = "linear-gradient(rgba(255,255,255,.78),rgba(255,255,255,.78)),url('" + image + "')";
      reader.dataset.paperImage = "true";
    } else {
      reader.style.removeProperty("background-image");
      delete reader.dataset.paperImage;
    }
  }
  function setStatus(message, error) {
    const node = $("readerPaperStatus");
    if (!node) return;
    node.textContent = message;
    node.style.color = error ? "#dc2626" : "";
  }
  function init() {
    const select = $("readerPaperStyle");
    const input = $("readerPaperImageInput");
    const clear = $("clearReaderPaperImage");
    if (!select) return;
    const savedStyle = read(STYLE_KEY, "default");
    select.value = allowedStyles.includes(savedStyle) ? savedStyle : "default";
    select.addEventListener("change", () => {
      write(STYLE_KEY, select.value);
      apply();
    });
    if (input) input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
        setStatus("8 MB altında JPG, PNG veya WebP görsel seçin.", true);
        input.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) { setStatus("Görsel işlenemedi.", true); return; }
          context.fillStyle = "#f3eee3";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          if (dataUrl.length > 1900000) {
            setStatus("Görsel depolama sınırını aşıyor. Daha küçük bir görsel deneyin.", true);
            return;
          }
          if (!write(IMAGE_KEY, dataUrl)) {
            setStatus("Cihaz depolama alanı yetersiz.", true);
            return;
          }
          apply();
          setStatus("Kâğıt görseli bu cihaza kaydedildi.");
        };
        image.onerror = () => setStatus("Görsel açılamadı.", true);
        image.src = String(reader.result || "");
      };
      reader.onerror = () => setStatus("Dosya okunamadı.", true);
      reader.readAsDataURL(file);
      input.value = "";
    });
    if (clear) clear.addEventListener("click", () => {
      try { localStorage.removeItem(IMAGE_KEY); } catch (_) {}
      apply();
      setStatus("Özel kâğıt görseli kaldırıldı.");
    });
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();