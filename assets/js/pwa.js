"use strict";
/* ==========================================================================
   Zenix Telemetry — pwa.js
   Registers the service worker (sw.js) and shows the "update ready" prompt.
   ========================================================================== */

function registerSW(){
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  const hadController = !!navigator.serviceWorker.controller;
  // sw.js changes whenever the version changes, so browsers install the new worker by themselves
  navigator.serviceWorker.register("sw.js").then(reg => {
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

// Start right away. This does not wait for the rest of the app, so the worker is always registered.
registerSW();
