/* ==========================================================================
   Zenix Telemetry — service worker
   - Saves the app's own files, so the app opens fast and also works offline.
   - Never touches video streams, the Worker, the channel list or channel logos.
   - New versions wait until the user taps "Update" (a video is never interrupted).
   The version below is set by scripts/bump-version.mjs; a new number makes browsers install a new worker.
   ========================================================================== */
"use strict";

const V = "2.5.3";
const CACHE = `zenix-${V}`;
const SCOPE = self.registration.scope;                 // works at the site root and in a sub-folder
const url = p => new URL(p, SCOPE).href;
const ASSETS_PATH = new URL("assets/", SCOPE).pathname;
const OFFLINE = url("offline.html");

// Saved in addition to the files that index.html asks for
const EXTRA = ["offline.html", "terms.html", "privacy.html", "site.webmanifest", "favicon.ico",
  "assets/img/logo.svg", "assets/img/developer.jpg", "assets/img/icons/icon-192.png", "assets/img/icons/favicon-32.png",
  "assets/img/icons/apple-touch-icon.png",
  "assets/img/shortcuts/favorites.png", "assets/img/shortcuts/recent.png", "assets/img/shortcuts/search.png"].map(url);
// Files the other pages ask for with the version number in the address (must match exactly)
const VERSIONED = ["assets/css/offline.css", "assets/js/offline.js", "assets/css/legal.css"].map(p => url(`${p}?v=${V}`));
// Third-party files the app needs to start (fetched with CORS, so they can be saved safely)
const EXTERNAL = ["https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js"];
const CORS_HOSTS = new Set(["cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"]);

self.addEventListener("install", e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // Read the page itself, so the saved files always match what this version of index.html loads
  const html = await (await fetch(url("index.html"), {cache: "reload"})).text();
  const used = [...html.matchAll(/(?:href|src)="((?:assets\/|favicon|site\.webmanifest)[^"]*)"/g)].map(m => url(m[1]));
  const own = [...new Set([url("./"), url("index.html"), ...used, ...EXTRA, ...VERSIONED])];
  await Promise.all(own.map(u => cache.add(new Request(u, {cache: "reload"})).catch(() => {})));
  await Promise.all(EXTERNAL.map(u => fetch(u, {mode: "cors", credentials: "omit"}).then(r => r.ok && cache.put(u, r)).catch(() => {})));
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("zenix-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

// The page asks for the new version only when the user taps "Update"
self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;            // video and audio use range requests
  if (req.destination === "video" || req.destination === "audio") return;
  const u = new URL(req.url);

  if (u.origin === self.location.origin){
    if (req.mode === "navigate") return e.respondWith(navigate(req).catch(() => fetch(req)));
    if (u.pathname.startsWith(ASSETS_PATH) || u.pathname.endsWith("/site.webmanifest") || u.pathname.endsWith("/favicon.ico"))
      return e.respondWith(swr(e, req).catch(() => fetch(req)));
    return;                                                                  // anything else goes straight to the network
  }
  if (CORS_HOSTS.has(u.hostname)) return e.respondWith(external(e, req).catch(() => fetch(req)));
  // Streams, the Worker, the channel list and channel logos are never intercepted.
});

// Pages: network first (4 s), then the saved copy, then the offline page
async function navigate(req){
  const cache = await caches.open(CACHE);
  try{
    const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(rej, 4000))]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  }catch{
    return (await cache.match(req, {ignoreSearch: true})) || (await cache.match(url("index.html"))) || (await cache.match(OFFLINE)) || Response.error();
  }
}

// App files: serve the saved copy at once, refresh it quietly in the background
async function swr(e, req){
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const net = fetch(req).then(r => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => null);
  if (hit){ e.waitUntil(net); return hit; }
  return (await net) || Response.error();
}

// Player library and fonts
async function external(e, req){
  const cache = await caches.open(CACHE), key = req.url;
  const hit = await cache.match(key);
  const net = fetch(key, {mode: "cors", credentials: "omit"}).then(r => { if (r.ok) cache.put(key, r.clone()); return r; }).catch(() => null);
  if (hit){ e.waitUntil(net); return hit; }
  return (await net) || Response.error();
}
