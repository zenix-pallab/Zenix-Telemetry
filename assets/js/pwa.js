"use strict";
/* ==========================================================================
   Zenix Telemetry — pwa.js
   Service worker registration, "update ready" prompt, offline notice,
   and home-screen shortcuts (?tab=fav, ?tab=recent, ?search=1).
   ========================================================================== */

function registerSW(){
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  const hadController = !!navigator.serviceWorker.controller;
  // The version in the address makes the browser install a new worker on every release
  navigator.serviceWorker.register(`sw.js?v=${VERSION}`).then(reg => {
    const prompt = () => toast("A new version is ready. Tap to update.", 20000, () => reg.waiting?.postMessage("SKIP_WAITING"));
    if (reg.waiting && navigator.serviceWorker.controller) prompt();
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) prompt(); });
    });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);   // look for updates hourly
  }).catch(() => {});
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloading) return;                          // the very first install must not reload the page
    reloading = true; location.reload();
  });
}

function bindNetwork(){
  addEventListener("offline", () => toast("You're offline. Channels need an internet connection to play.", 4500));
  addEventListener("online", () => toast("Back online"));
}

// Home-screen shortcuts open the app on a specific tab
function applyLaunchParams(){
  const p = new URLSearchParams(location.search), t = p.get("tab");
  if (t === "fav" || t === "recent") setTab(t);
  if (p.has("search")){ if (mobileQ.matches) $("#sopen").click(); else $("#q").focus(); }
}
