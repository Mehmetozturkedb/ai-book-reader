(function () {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }

  function cleanText(text) {
    return (text || "")
      .replace(/\r\n/g, "\n")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
      .trim();
  }

  function splitParagraphs(rawText) {
    const cleaned = cleanText(rawText);
    if (!cleaned) return [];
    const blocks = cleaned
      .split(/\n{2,}/)
      .map((b) => b.replace(/\n+/g, " ").trim())
      .filter((b) => b.length > 0);

    if (blocks.length > 1) return blocks;

    // Tek blok uzun metinlerde cümleleri makul paragraflara böl
    const sentences = cleaned.split(/(?<=[.!?…])\s+/);
    const result = [];
    let buffer = "";
    for (const s of sentences) {
      if ((buffer + " " + s).trim().length > 420) {
        if (buffer) result.push(buffer.trim());
        buffer = s;
      } else {
        buffer = (buffer + " " + s).trim();
      }
    }
    if (buffer) result.push(buffer.trim());
    return result;
  }

  async function parseTXT(file) {
    const text = await file.text();
    const paragraphs = splitParagraphs(text);
    return {
      title: file.name.replace(/\.txt$/i, ""),
      chapters: [
        {
          title: "Tam Metin",
          paragraphs: paragraphs.length ? paragraphs : ["(Dosya boş görünüyor)"]
        }
      ]
    };
  }

  async function createPDFCover(pdf) {
    try {
      const page = await pdf.getPage(1);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(1.25, 420 / Math.max(baseViewport.width, baseViewport.height));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return null;
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      await page.render({ canvasContext: context, viewport }).promise;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
      canvas.width = 0;
      canvas.height = 0;
      return blob && blob.size ? blob : null;
    } catch (error) {
      console.warn("PDF kapak görseli oluşturulamadı:", error);
      return null;
    }
  }

  async function parsePDF(file) {
    const buffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
    const coverBlob = await createPDFCover(pdf);
    const chapters = [];

    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const lines = [];
      let lastY = null;
      let currentLine = "";

      for (const item of content.items) {
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str || "";
        } else {
          currentLine += (currentLine ? " " : "") + (item.str || "");
        }
        lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());

      const pageText = lines.join("\n\n");
      const paragraphs = splitParagraphs(pageText);
      if (paragraphs.length > 0) {
        chapters.push({
          title: `Sayfa ${p}`,
          paragraphs
        });
      }
    }

    return {
      title: file.name.replace(/\.pdf$/i, ""),
      coverBlob,
      chapters: chapters.length
        ? chapters
        : [{ title: "Sayfa 1", paragraphs: ["(PDF içinde okunabilir metin bulunamadı. Taranmış görsel olabilir.)"] }]
    };
  }

  async function parseEPUB(file) {
    const buffer = await file.arrayBuffer();
    const zip = await window.JSZip.loadAsync(buffer);
    const parser = new DOMParser();

    const containerFile = zip.file("META-INF/container.xml");
    if (!containerFile) throw new Error("Geçerli bir EPUB değil (container.xml bulunamadı).");

    const containerXml = await containerFile.async("text");
    const containerDoc = parser.parseFromString(containerXml, "application/xml");
    const rootfileEl = containerDoc.querySelector("rootfile");
    const opfPath = rootfileEl ? rootfileEl.getAttribute("full-path") : null;
    if (!opfPath) throw new Error("EPUB paket dosyası (OPF) bulunamadı.");

    const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
    const opfFile = zip.file(opfPath);
    if (!opfFile) throw new Error("OPF dosyası okunamadı.");

    const opfXml = await opfFile.async("text");
    const opfDoc = parser.parseFromString(opfXml, "application/xml");

    const titleEl = opfDoc.querySelector("metadata > title, title");
    const bookTitle = (titleEl && titleEl.textContent.trim()) || file.name.replace(/\.epub$/i, "");
    const metadataText = (name) => {
      const node = Array.from(opfDoc.getElementsByTagName("*")).find((el) => el.localName && el.localName.toLowerCase() === name);
      return node ? cleanText(node.textContent) : "";
    };
    const author = metadataText("creator");
    const publicationDate = metadataText("date");
    const description = metadataText("description");
    const language = metadataText("language");
    const publisher = metadataText("publisher");
    const translators = Array.from(opfDoc.getElementsByTagName("*"))
      .filter((el) => el.localName && el.localName.toLowerCase() === "contributor")
      .filter((el) => /translator|çevirmen|trl/i.test(el.getAttribute("role") || "") || /translator|çevirmen|trl/i.test(el.getAttribute("opf:role") || ""))
      .map((el) => cleanText(el.textContent)).filter(Boolean);

    const manifest = {};
    const manifestItems = {};
    opfDoc.querySelectorAll("manifest > item").forEach((item) => {
      const id = item.getAttribute("id");
      manifest[id] = item.getAttribute("href");
      manifestItems[id] = {
        href: item.getAttribute("href"),
        mediaType: item.getAttribute("media-type") || "",
        properties: item.getAttribute("properties") || ""
      };
    });
    const legacyCoverId = opfDoc.querySelector('metadata meta[name="cover"]')?.getAttribute("content");
    const coverItem = Object.values(manifestItems).find((item) =>
      item.properties.split(/\s+/).includes("cover-image")
    ) || manifestItems[legacyCoverId];
    let coverBlob = null;
    if (coverItem && coverItem.href) {
      const coverPath = opfDir + coverItem.href.split("#")[0];
      const coverFile = zip.file(decodeURIComponent(coverPath)) || zip.file(coverPath);
      if (coverFile) coverBlob = await coverFile.async("blob");
    }

    const spineIds = Array.from(opfDoc.querySelectorAll("spine > itemref")).map((ref) =>
      ref.getAttribute("idref")
    );

    const chapters = [];
    let chapterIndex = 1;

    for (const id of spineIds) {
      const href = manifest[id];
      if (!href) continue;
      const fullPath = opfDir + href.split("#")[0];
      const chapterFile = zip.file(decodeURIComponent(fullPath)) || zip.file(fullPath);
      if (!chapterFile) continue;

      const html = await chapterFile.async("text");
      const doc = parser.parseFromString(html, "text/html");
      doc.querySelectorAll("script, style").forEach((el) => el.remove());

      const heading = doc.querySelector("h1, h2, h3");
      const chapterTitle =
        (heading && heading.textContent.trim()) || `Bölüm ${chapterIndex}`;

      const paragraphs = Array.from(doc.querySelectorAll("p, li, blockquote"))
        .map((el) => cleanText(el.textContent))
        .filter((t) => t.length > 0);

      if (paragraphs.length === 0) {
        const fallback = splitParagraphs(doc.body ? doc.body.textContent : "");
        if (fallback.length) chapters.push({ title: chapterTitle, paragraphs: fallback });
      } else {
        chapters.push({ title: chapterTitle, paragraphs });
      }
      chapterIndex++;
    }

    return {
      title: bookTitle,
      author,
      publicationDate,
      firstPublicationYear: (publicationDate.match(/(?:18|19|20)\d{2}/) || [])[0] || "",
      description,
      language,
      publisher,
      translator: translators.join(", "),
      coverBlob,
      chapters: chapters.length
        ? chapters
        : [{ title: "İçerik", paragraphs: ["(EPUB içinde okunabilir metin bulunamadı.)"] }]
    };
  }


  // Fast library import: read only metadata and optional cover artwork.
  // Full chapter extraction is deferred until the user opens the book.
  async function readMetadata(file) {
    const name = (file.name || "").toLowerCase();
    if (name.endsWith(".txt")) return { title: file.name.replace(/\.txt$/i, "") };
    if (name.endsWith(".pdf")) {
      const buffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
      let coverBlob = null;
      try { coverBlob = await createPDFCover(pdf); }
      finally { if (typeof pdf.destroy === "function") await pdf.destroy(); }
      return { title: file.name.replace(/\.pdf$/i, ""), coverBlob };
    }
    if (name.endsWith(".epub")) {
      const buffer = await file.arrayBuffer();
      const zip = await window.JSZip.loadAsync(buffer);
      const parser = new DOMParser();
      const containerFile = zip.file("META-INF/container.xml");
      if (!containerFile) throw new Error("Geçerli bir EPUB değil (container.xml bulunamadı).");
      const containerXml = await containerFile.async("text");
      const containerDoc = parser.parseFromString(containerXml, "application/xml");
      const rootfileEl = containerDoc.querySelector("rootfile");
      const opfPath = rootfileEl ? rootfileEl.getAttribute("full-path") : null;
      if (!opfPath) throw new Error("EPUB paket dosyası (OPF) bulunamadı.");
      const opfFile = zip.file(opfPath);
      if (!opfFile) throw new Error("OPF dosyası okunamadı.");
      const opfXml = await opfFile.async("text");
      const opfDoc = parser.parseFromString(opfXml, "application/xml");
      const metadataText = key => {
        const node = Array.from(opfDoc.getElementsByTagName("*")).find(el => el.localName && el.localName.toLowerCase() === key);
        return node ? cleanText(node.textContent) : "";
      };
      const titleEl = opfDoc.querySelector("metadata > title, title");
      const publicationDate = metadataText("date");
      const manifestItems = Array.from(opfDoc.querySelectorAll("manifest > item")).map(item => ({
        href: item.getAttribute("href"), properties: item.getAttribute("properties") || "", id: item.getAttribute("id")
      }));
      const legacyCoverId = opfDoc.querySelector('metadata meta[name="cover"]')?.getAttribute("content");
      const coverItem = manifestItems.find(item => item.properties.split(/\s+/).includes("cover-image")) ||
        manifestItems.find(item => item.id === legacyCoverId);
      let coverBlob = null;
      if (coverItem && coverItem.href) {
        const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
        const coverPath = opfDir + coverItem.href.split("#")[0];
        const coverFile = zip.file(decodeURIComponent(coverPath)) || zip.file(coverPath);
        if (coverFile) coverBlob = await coverFile.async("blob");
      }
      const translators = Array.from(opfDoc.getElementsByTagName("*"))
        .filter(el => el.localName && el.localName.toLowerCase() === "contributor")
        .filter(el => /translator|çevirmen|trl/i.test(el.getAttribute("role") || "") || /translator|çevirmen|trl/i.test(el.getAttribute("opf:role") || ""))
        .map(el => cleanText(el.textContent)).filter(Boolean);
      return {
        title: (titleEl && titleEl.textContent.trim()) || file.name.replace(/\.epub$/i, ""),
        author: metadataText("creator"), publicationDate,
        firstPublicationYear: (publicationDate.match(/(?:18|19|20)\d{2}/) || [])[0] || "",
        description: metadataText("description"), language: metadataText("language"),
        publisher: metadataText("publisher"), translator: translators.join(", "), coverBlob
      };
    }
    throw new Error("Desteklenmeyen dosya formatı. Lütfen PDF, EPUB veya TXT seç.");
  }

  window.BookParser = {
    async readMetadata(file) { return readMetadata(file); },
    async parseFile(file) {
      const name = (file.name || "").toLowerCase();
      if (name.endsWith(".pdf")) return parsePDF(file);
      if (name.endsWith(".epub")) return parseEPUB(file);
      if (name.endsWith(".txt")) return parseTXT(file);
      throw new Error("Desteklenmeyen dosya formatı. Lütfen PDF, EPUB veya TXT seç.");
    }
  };
})();
