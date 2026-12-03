"use strict";
/* ==========================================================================
   Zenix Telemetry — about.js
   Three-dot menu (share, app info, developer info, legal links) and the
   Developer / App info dialogs.
   ========================================================================== */

async function shareApp(){
  const url = location.href.split("#")[0];
  const data = {title:"Zenix Telemetry", text:"Free live TV: search public channels, rewind live and see what's on.", url};
  if (navigator.share){
    try{ await navigator.share(data); return; }catch(e){ if (e && e.name === "AbortError") return; }
  }
  try{ await navigator.clipboard.writeText(url); toast("Link copied"); }
  catch{ toast(url); }
}

// "Install app": Chrome and Edge offer a real install prompt; other browsers get a short how-to
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });
addEventListener("appinstalled", () => { installEvt = null; syncInstall(); toast("App installed"); });
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function syncInstall(){ const b = $("#miInstall"); if (b) b.hidden = isStandalone(); }
async function installApp(){
  if (installEvt){ const e = installEvt; installEvt = null; e.prompt(); try{ await e.userChoice; }catch{} return; }
  if (/iphone|ipad|ipod/i.test(navigator.userAgent || "")) toast("Tap the Share button, then “Add to Home Screen”", 5000);
  else toast("Open your browser menu and choose “Install app” or “Add to Home screen”", 5000);
}

function openAppInfo(){
  const n = channels.length, c = cos.filter(x => x.code !== "??").length;
  $("#infoCount").textContent = n ? `${n.toLocaleString()} in ${c} countries` : "Loading…";
  openDialog($("#dI"));
}

function bindAbout(){
  const btn = $("#menuBtn"), menu = $("#appMenu"), dev = $("#dA"), info = $("#dI");
  const items = () => $$('[role="menuitem"]', menu).filter(x => !x.hidden);
  const isOpen = () => !menu.hidden;
  const openMenu = () => {
    clearTimeout(openMenu.t); syncInstall(); menu.classList.remove("closing"); menu.hidden = false;
    btn.setAttribute("aria-expanded", "true"); items()[0]?.focus({preventScroll:true});
  };
  const closeMenu = (back) => {
    if (!isOpen()) return;
    menu.classList.add("closing"); btn.setAttribute("aria-expanded", "false");
    openMenu.t = setTimeout(() => { menu.hidden = true; menu.classList.remove("closing"); }, 170);
    if (back) btn.focus({preventScroll:true});
  };

  btn.onclick = e => { e.stopPropagation(); isOpen() ? closeMenu() : openMenu(); };
  document.addEventListener("click", e => { if (isOpen() && !menu.contains(e.target) && !btn.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", e => {
    if (!isOpen()) return;
    if (e.key === "Escape"){ e.preventDefault(); closeMenu(true); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp"){
      e.preventDefault(); const list = items(), i = list.indexOf(document.activeElement);
      list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
    }
  });

  $("#miShare").onclick = () => { closeMenu(); shareApp(); };
  $("#miInstall").onclick = () => { closeMenu(); installApp(); };
  $("#miApp").onclick = () => { closeMenu(); openAppInfo(); };
  $("#miDev").onclick = () => { closeMenu(); openDialog(dev); };
  $$("a", menu).forEach(a => a.addEventListener("click", () => closeMenu()));
  $("#aboutBtn").onclick = () => openDialog(dev);
  $("#aX").onclick = () => closeDialog(dev);
  $("#iX").onclick = () => closeDialog(info);

  $$(".verNum").forEach(e => { e.textContent = VERSION; });
  $("#infoLogo").innerHTML = LOGO;
  $("#yr").textContent = new Date().getFullYear();
  if (location.hash === "#about") openDialog(dev);        // zenix-telemetry.vercel.app/#about
  else if (location.hash === "#info") openAppInfo();      // zenix-telemetry.vercel.app/#info
}
