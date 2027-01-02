(function () {
  "use strict";

  const CONFIG_URL = "assets/config/launch-assets.json";
  let currentConfig = null;

  function applyImage(element, asset) {
    if (!element || !asset || !asset.src) return;
    element.src = asset.src;
    element.alt = asset.alt || "";
    element.dataset.assetKey = asset.src;
    if (asset.fit) element.style.objectFit = asset.fit;
    element.hidden = false;
  }

  async function load(options) {
    const settings = options || {};
    const response = await fetch(CONFIG_URL, {
      cache: settings.cache === "reload" ? "reload" : "no-cache"
    });
    if (!response.ok) throw new Error("Açılış görsel ayarları yüklenemedi: " + response.status);
    const config = await response.json();
    if (!config || config.schemaVersion !== 1 || !config.assets) {
      throw new Error("Açılış görsel ayar dosyası geçersiz.");
    }

    currentConfig = config;
    applyImage(document.getElementById("launchLogo"), config.assets.logo);
    applyImage(document.getElementById("launchAddBookButtonImage"), config.assets.addBookButton);

    document.dispatchEvent(new CustomEvent("launchassets:loaded", {
      detail: { config: currentConfig }
    }));
    return currentConfig;
  }

  window.LaunchAssetManager = Object.freeze({
    load,
    reload: function () { return load({ cache: "reload" }); },
    getConfig: function () {
      return currentConfig ? JSON.parse(JSON.stringify(currentConfig)) : null;
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    load().catch(function (error) {
      console.error("[LaunchAssetManager]", error);
      document.dispatchEvent(new CustomEvent("launchassets:error", { detail: error }));
    });
  });
})();
