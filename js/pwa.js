(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .then(function () {
        var status = document.getElementById("statusText");
        if (status && !navigator.onLine) status.textContent = "Çevrimdışı · kayıtlı içerik";
      })
      .catch(function (error) {
        console.warn("Çevrimdışı önbellek etkinleştirilemedi:", error);
      });
  });
})();
