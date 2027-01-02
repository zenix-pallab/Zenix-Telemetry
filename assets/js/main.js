"use strict";
/* ==========================================================================
   Zenix Telemetry — main.js
   Start-up, keyboard shortcuts. Loaded last.
   ========================================================================== */

async function init(){
  skeleton(); overlay({logo:true, spinner:true, title:"Loading channels…"});
  try{
    const m = ingest(await getPlaylist());
    // first visit: start with the country of the browser language, if the list has it
    if (store.get("dk:f", null) === null){ try{ const r = new Intl.Locale(navigator.language).region; if (r && m.has(r)) F.co = r; }catch{} }
    if (F.co && !m.has(F.co)) F.co = "";
    favLabel(); applyFilters(); idle(); moveInd(); applyLaunchParams();
  }catch{
    list.innerHTML = ""; note("<b>Couldn't load the channel list</b>Check your internet connection and try again.", ["Try again", init]);
    overlay({title:"Couldn't load channels", text:"Check your internet connection, then try again.", actions:[["Try again", init, true]]});
  }
}

function bindKeys(){
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target.tagName;
    if (e.key === "Escape"){ if (tag === "INPUT") e.target.blur(); else if (stage.classList.contains("pfs")) exitFs(); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(tag) || document.querySelector("dialog[open]") || !$("#appMenu").hidden) return;
    if (tag === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    const k = e.key.toLowerCase();
    if (k === "/"){ e.preventDefault(); $("#q").focus(); }
    else if (k === " " && current){ e.preventDefault(); togglePlay(); }
    else if ((e.key === "ArrowLeft" || k === "j") && current){ e.preventDefault(); jump(-10); hud("−10s"); }
    else if ((e.key === "ArrowRight" || k === "l") && current){ e.preventDefault(); jump(10); hud("+10s"); }
    else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !e.target.closest("#list")){ e.preventDefault(); setVol(video.volume + (e.key === "ArrowUp" ? .05 : -.05)); }
    else if (k === "i" && document.pictureInPictureEnabled) $("#pip").click();
    else if (k === "n") step(1); else if (k === "p") step(-1);
    else if (k === "f") fullscreen(); else if (k === "m") video.muted = !video.muted;
    else if (k === "s" && current) toggleFav(current);
  });
}

// Home-screen shortcuts open the app on a specific tab (?tab=fav, ?tab=recent, ?search=1)
function applyLaunchParams(){
  const p = new URLSearchParams(location.search), t = p.get("tab");
  if (t === "fav" || t === "recent") setTab(t);
  if (p.has("search")){ if (mobileQ.matches) $("#sopen").click(); else $("#q").focus(); }
}

function bindNetwork(){
  // Show the offline page as soon as the connection drops (it returns here when the internet is back)
  let wait = 0;
  addEventListener("pageshow", () => document.body.classList.remove("leaving"));
  const goOffline = () => {
    clearTimeout(wait);
    wait = setTimeout(async () => {          // short pause, so switching Wi-Fi to mobile data does nothing
      if (navigator.onLine) return;
      const saved = await window.caches?.match("offline.html", {ignoreSearch: true});
      if (saved && navigator.serviceWorker?.controller){
        document.body.classList.add("leaving");            // fade the app out first
        setTimeout(() => location.replace("offline.html"), 380);
      }
      else toast("You're offline. Channels need an internet connection to play.", 4500);
    }, 1500);
  };
  addEventListener("offline", goOffline);
  if (!navigator.onLine) goOffline();
  addEventListener("online", () => toast("Back online"));
}

function boot(){
  injectIcons();
  enhanceDialogs();
  ensureInd();
  bindPlayer(); bindGuide(); bindUI(); bindAbout(); bindKeys(); bindNetwork(); bindConsent();
  addEventListener("resize", debounce(moveInd, 120));
  document.fonts?.ready.then(moveInd);
  init();
}
boot();
