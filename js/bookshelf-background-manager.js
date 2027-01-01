(function () {
  "use strict";
  const STORAGE_KEY = "aiBookReaderProBookshelfBackgroundId";
  const scriptUrl = document.currentScript && document.currentScript.src;
  const catalogUrl = scriptUrl ? new URL("../assets/bookshelf-backgrounds/catalog.json", scriptUrl).href : null;
  let catalogPromise = null;
  function hasVerifiedProAccess() {
    try { return typeof window.AIBookReaderProAccess === "function" && window.AIBookReaderProAccess() === true; }
    catch (_) { return false; }
  }
  function readStoredId() { try { return localStorage.getItem(STORAGE_KEY) || ""; } catch (_) { return ""; } }
  function clearStoredId() { try { localStorage.removeItem(STORAGE_KEY); } catch (_) {} }
  function restoreExistingDesign(list, clearPreference) {
    if (!list) return;
    list.removeAttribute("data-pro-background-active");
    list.style.removeProperty("--bookshelf-gallery-image");
    if (clearPreference) clearStoredId();
  }
  function loadCatalog() {
    if (!catalogUrl) return Promise.reject(new Error("Catalog URL unavailable"));
    if (!catalogPromise) catalogPromise = fetch(catalogUrl).then((r) => {
      if (!r.ok) throw new Error("Catalog unavailable");
      return r.json();
    }).then((data) => {
      if (!data || data.version !== 1 || !Array.isArray(data.items)) throw new Error("Invalid catalog");
      return data;
    }).catch((error) => { catalogPromise = null; throw error; });
    return catalogPromise;
  }
  function findItem(catalog, id) {
    return catalog.items.find((item) => item && item.id === id && item.pro === true &&
      typeof item.file === "string" && /^[a-z0-9][a-z0-9-]*\\.webp$/i.test(item.file));
  }
  function preloadImage(url) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = url;
    });
  }
  async function applyItem(item, list) {
    if (!item || !list || !hasVerifiedProAccess()) return false;
    const imageUrl = new URL(item.file, catalogUrl).href;
    if (!(await preloadImage(imageUrl))) { restoreExistingDesign(list, true); return false; }
    try { localStorage.setItem(STORAGE_KEY, item.id); }
    catch (_) { restoreExistingDesign(list, false); return false; }
    list.style.setProperty("--bookshelf-gallery-image", 'url("' + imageUrl.replace(/"/g, "%22") + '")');
    list.setAttribute("data-pro-background-active", "true");
    return true;
  }
  async function initialize(panel, list) {
    if (!panel || !list) return { status: "unavailable" };
    if (!hasVerifiedProAccess()) { restoreExistingDesign(list, false); return { status: "locked" }; }
    const selectedId = readStoredId();
    if (!selectedId) return { status: "no-selection" };
    try {
      const item = findItem(await loadCatalog(), selectedId);
      if (!item) { restoreExistingDesign(list, true); return { status: "fallback-invalid-selection" }; }
      const applied = await applyItem(item, list);
      return { status: applied ? "restored" : "fallback-image-unavailable" };
    } catch (_) { restoreExistingDesign(list, true); return { status: "fallback-catalog-unavailable" }; }
  }
  async function select(id, panel, list) {
    if (!hasVerifiedProAccess() || !panel || !list) return false;
    try { return await applyItem(findItem(await loadCatalog(), id), list); }
    catch (_) { restoreExistingDesign(list, true); return false; }
  }
  function clear(panel, list) { restoreExistingDesign(list, true); return Boolean(panel && list); }
  // No verifier or gallery UI is included. Without a genuine entitlement provider,
  // access remains denied and the current bookshelf design is left untouched.
  window.AIBookShelfBackgrounds = Object.freeze({ initialize, select, clear });
})();
