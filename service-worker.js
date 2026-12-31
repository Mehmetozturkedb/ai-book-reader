"use strict";

const CACHE_NAME = "ai-book-reader-shell-v3";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/icons/app-icon.svg",
  "./css/style.css",
  "./js/parser.js",
  "./js/tts.js",
  "./js/library.js",
  "./js/bookmarks.js",
  "./js/book-search.js",
  "./js/app.js",
  "./js/bookshelf-ui.js",
  "./js/reader-paper.js",
  "./js/bookshelf-moon-redesign.js",
  "./js/native-folder-import.js",
  "./js/native-tts.js",
  "./js/pwa-register.js"
];
const CDN_ASSETS = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(SHELL_ASSETS.map(async url => {
      try { await cache.add(url); } catch (error) { console.warn("App shell asset could not be cached:", url, error); }
    }));
    await Promise.all(CDN_ASSETS.map(async url => {
      try {
        const response = await fetch(url, { mode: "cors", cache: "reload" });
        if (response.ok && response.type !== "opaque") await cache.put(url, response);
      } catch (error) {
        console.warn("Optional reader library could not be precached:", url, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("ai-book-reader-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isReaderCdn = CDN_ASSETS.includes(url.href);
  const isSameOrigin = url.origin === self.location.origin;
  if (!isSameOrigin && !isReaderCdn) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        cache.put("./index.html", response.clone()).catch(() => {});
        return response;
      } catch (_) {
        return (await caches.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && (isSameOrigin || response.type !== "opaque")) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      return Response.error();
    }
  })());
});
