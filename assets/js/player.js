"use strict";
/* ==========================================================================
   Zenix Telemetry — player.js
   Playback (hls.js), live timeline, controls, quality menu, fullscreen,
   touch gestures, stall watchdog.
   ========================================================================== */

const LOGO = $(".logo").outerHTML;
const video = $("#v"), stage = $("#stage"), ov = $("#ov"), menu = $("#menu"), qbtn = $("#qbtn"), seek = $("#seek");
let hls = null, current = null, timer = 0, runId = 0, recovered = false, dragging = false, ovT = 0, hideT = 0, hudT = 0;
let wd = {t:-1, at:0, tries:0};
const viaSet = new Set(store.get("dk:via", []));   // channels that need the backup route

/* ---------- Status overlay ---------- */
function overlay({spinner, title, text, actions = [], clear, logo} = {}){
  clearTimeout(ovT); ov.hidden = false; ov.className = "ov" + (clear ? " clear" : ""); ov.replaceChildren(); stage.classList.toggle("busy", !clear);
  const box = document.createElement("div");
  if (logo){ const l = el("div", "ov-logo"); l.innerHTML = LOGO; box.append(l); }
  if (spinner) box.append(el("div", "spin"));
  if (title) box.append(el("h2", null, title));
  if (text) box.append(el("p", null, text));
  if (actions.length){
    const r = el("div", "acts-row");
    for (const [label, fn, pri] of actions){ const b = el("button", "btn" + (pri ? " pri" : ""), label); b.type = "button"; b.onclick = fn; r.append(b); }
    box.append(r);
  }
  ov.append(box);
}
function hideOverlay(){ stage.classList.remove("busy"); ov.classList.add("out"); clearTimeout(ovT); ovT = setTimeout(() => { ov.hidden = true; }, 260); }
function idle(){
  const last = byUrl.get(recent[0]), actions = [];
  if (last) actions.push([`Resume ${last.name}`, () => start(last), true]);
  overlay({logo:true, title:"Pick a channel to start watching", text:"Search by name, or choose a country and category.", actions});
}

/* ---------- Quality and audio menu ---------- */
function buildMenu(){
  menu.replaceChildren();
  const lv = hls?.levels || [], at = hls?.audioTracks || [];
  qbtn.hidden = !(lv.length > 1 || at.length > 1);
  if (qbtn.hidden) return;
  const section = (title, items) => {
    menu.append(el("h3", null, title));
    for (const [label, on, fn] of items){
      const b = el("button"); b.type = "button"; b.setAttribute("role", "menuitemradio"); b.setAttribute("aria-checked", on);
      b.append(el("span", null, label)); b.onclick = () => { fn(); menu.hidden = true; buildMenu(); }; menu.append(b);
    }
  };
  if (lv.length > 1){
    const items = [["Auto", hls.autoLevelEnabled, () => { hls.currentLevel = -1; }]];
    lv.map((l, i) => [l, i]).sort((a, b) => (b[0].height || 0) - (a[0].height || 0) || b[0].bitrate - a[0].bitrate)
      .forEach(([l, i]) => items.push([l.height ? `${l.height}p` : `${Math.round(l.bitrate / 1000)} kbps`, !hls.autoLevelEnabled && hls.currentLevel === i, () => { hls.currentLevel = i; }]));
    section("Quality", items);
  }
  if (at.length > 1) section("Audio", at.map((a, i) => [a.name || a.lang || `Track ${i + 1}`, hls.audioTrack === i, () => { hls.audioTrack = i; }]));
  const cur = hls.levels[hls.currentLevel];
  $("#qlabel").textContent = hls.autoLevelEnabled ? (cur?.height ? `Auto (${cur.height}p)` : "Auto") : (cur?.height ? `${cur.height}p` : "Custom");
}

/* ---------- Live timeline ---------- */
function poke(){ stage.classList.add("active"); clearTimeout(hideT); hideT = setTimeout(() => { if (menu.hidden && !dragging) stage.classList.remove("active"); }, 3000); }
function isLive(){
  if (hls){ const d = hls.levels?.[hls.currentLevel >= 0 ? hls.currentLevel : hls.loadLevel]?.details; if (d) return !!d.live; }
  return !isFinite(video.duration);
}
function liveInfo(){
  const s = video.seekable; if (!s.length) return null;
  const end = s.end(s.length - 1); let edge = hls?.liveSyncPosition; if (!edge || edge > end) edge = end;
  return {start: s.start(0), edge, behind: Math.max(0, edge - video.currentTime)};
}
function updateBar(){
  if (!current) return;
  $("#pp").innerHTML = ico(video.paused ? "play" : "pause", 22);
  const lv = $("#lv"); let behind = 0; const live = isLive();
  if (live){
    const i = liveInfo(); if (!i) return;
    seek.disabled = i.edge - i.start < 6; seek.min = i.start; seek.max = i.edge;
    if (!dragging) seek.value = Math.min(video.currentTime, i.edge);
    behind = i.behind > 6 ? i.behind : 0;
    if (!behind && !dragging) seek.value = i.edge;   // while LIVE the dot sits at the very end
    lv.className = "lv" + (behind ? "" : " on"); lv.textContent = behind ? "−" + fmtClock(behind) : "LIVE";
  } else if (isFinite(video.duration) && video.duration > 0){
    seek.disabled = false; seek.min = 0; seek.max = video.duration; if (!dragging) seek.value = video.currentTime;
    lv.className = "lv on"; lv.style.cursor = "default"; lv.textContent = `${fmtClock(video.currentTime)} / ${fmtClock(video.duration)}`;
  }
  seek.classList.toggle("behind", !live || !!behind);   // red only while truly live
  const span = seek.max - seek.min; seek.style.setProperty("--p", (span > 0 ? (seek.value - seek.min) / span * 100 : 100) + "%");
}
function jump(sec){
  const i = isLive() && liveInfo(), lo = i ? i.start : 0, hi = i ? i.edge : (video.duration || Infinity);
  video.currentTime = Math.min(hi, Math.max(lo, video.currentTime + sec));
}
const togglePlay = () => video.paused ? video.play().catch(() => {}) : video.pause();
function hud(t){ const h = $("#hud"); h.textContent = t; h.classList.add("on"); clearTimeout(hudT); hudT = setTimeout(() => h.classList.remove("on"), 900); }
function setVol(v){ v = Math.min(1, Math.max(0, v)); video.volume = v; video.muted = false; hud(`Volume ${Math.round(v * 100)}%`); }

/* ---------- Fullscreen ---------- */
const isFs = () => !!document.fullscreenElement || stage.classList.contains("pfs");
async function enterFs(){
  if (stage.requestFullscreen){
    try{ await stage.requestFullscreen(); try{ await screen.orientation.lock("landscape"); }catch{} }
    catch{ stage.classList.add("pfs"); }
  } else stage.classList.add("pfs");   // iPhone: keeps our own controls and gestures
}
function exitFs(){
  if (document.fullscreenElement){ try{ screen.orientation.unlock(); }catch{} document.exitFullscreen(); }
  stage.classList.remove("pfs");
}
const fullscreen = () => isFs() ? exitFs() : enterFs();

/* ---------- Playback ---------- */
function teardown(){
  clearTimeout(timer); menu.hidden = true; qbtn.hidden = true;
  if (hls){ hls.destroy(); hls = null; }
  video.pause(); video.removeAttribute("src"); video.load();
}
function showInfo(c){
  $("#title").textContent = $("#tbTitle").textContent = c.name; stage.classList.add("has");
  const sub = $("#sub"); sub.replaceChildren(el("span", "tag", "LIVE"), el("span", null, `${c.country.flag} ${c.country.name}`), el("span", null, c.cats.join(", ")));
  $("#nowAv").replaceChildren(avatar(c, true));
  $("#prev").disabled = $("#next").disabled = $("#fav").disabled = false;
  const row = $(".mrow"); row.classList.remove("swap"); void row.offsetWidth; row.classList.add("swap");
  syncFav(); showEPG(); loadEPG(c.country.code).then(showEPG); document.title = `${c.name}: Zenix Telemetry`;
}
function start(c, viaProxy = false, keepTries = false){
  if (c !== current){
    current?.el?.removeAttribute("aria-selected"); current = c; c.el?.setAttribute("aria-selected", "true");
    recent = [c.url, ...recent.filter(u => u !== c.url)].slice(0, RECENT_MAX); store.set("dk:recent", recent); showInfo(c);
  }
  const id = ++runId; recovered = false; teardown();
  wd = {t:-1, at:Date.now(), tries: keepTries ? wd.tries : 0};
  const insecure = location.protocol === "https:" && c.url.startsWith("http:");
  viaProxy = !!PROXY && (viaProxy || viaSet.has(c.url) || insecure); c.via = viaProxy;
  if (insecure && !PROXY) return fail(c, "This channel uses an insecure (HTTP) stream, and browsers block those on secure sites.");
  const src = viaProxy ? `${PROXY}/proxy?url=${encodeURIComponent(c.url)}` : c.url;
  overlay({spinner:true, title: viaProxy ? "Trying another route…" : "Tuning in…", text:c.name});
  const giveUp = () => { if (id !== runId) return; if (!viaProxy && PROXY) start(c, true, true); else fail(c, "This channel isn't responding right now. It may be offline, or blocked in your region."); };
  timer = setTimeout(giveUp, 30000);
  video.onplaying = () => {
    if (id !== runId) return;
    clearTimeout(timer); hideOverlay(); poke(); c.deadAt = 0; paintRow(c);
    video.classList.remove("in"); void video.offsetWidth; video.classList.add("in");
    if (viaProxy && !viaSet.has(c.url)){ viaSet.add(c.url); store.set("dk:via", [...viaSet].slice(-200)); }
  };
  if (window.Hls && Hls.isSupported()){
    hls = new Hls(HLS_CFG); hls.loadSource(src); hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => { buildMenu(); video.play().catch(() => {}); });
    hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, buildMenu); hls.on(Hls.Events.LEVEL_SWITCHED, buildMenu);
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (!d.fatal || id !== runId) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered){ recovered = true; hls.recoverMediaError(); return; }
      giveUp();
    });
  } else if (video.canPlayType("application/vnd.apple.mpegurl")){
    video.src = src; video.play().catch(() => {}); video.onerror = giveUp;
  } else fail(c, "This browser can't play HLS streams. Try Chrome, Edge, Firefox or Safari.");
}
function fail(c, text){
  if (c !== current) return;
  clearTimeout(timer); c.deadAt = Date.now(); paintRow(c);
  overlay({title:"This channel isn't playing", text, actions:[["Try again", () => start(c)], ["Next channel", () => step(1), true]]});
}
function step(dir){
  if (!filtered.length) return;
  let i = filtered.indexOf(current);
  for (let k = 0; k < filtered.length; k++){
    i = (i + dir + filtered.length) % filtered.length;
    if (!isDead(filtered[i]) || k === filtered.length - 1){ reveal(filtered[i]); return start(filtered[i]); }
  }
}

/* Some streams freeze: the playlist stops updating, the old buffer replays and then stops while the bar still says LIVE.
   If the picture stops moving we jump to live, try the backup route, then give up honestly. */
function watchdog(){
  if (!current || video.paused || video.seeking || video.readyState === 0 || (!ov.hidden && !ov.classList.contains("clear"))){ wd.t = video.currentTime; wd.at = Date.now(); return; }
  if (Math.abs(video.currentTime - wd.t) > 0.05){ wd.t = video.currentTime; wd.at = Date.now(); return; }
  const stuck = Date.now() - wd.at;
  if (stuck > 8000 && stuck < 8700){ const i = isLive() && liveInfo(); if (i && i.behind > 3) video.currentTime = i.edge; hls?.startLoad(); }
  else if (stuck > 22000){
    wd.at = Date.now();
    if (wd.tries < 2){ wd.tries++; start(current, wd.tries > 1 || !!current.via, true); }
    else fail(current, "This channel stopped sending video. Its stream looks frozen or offline.");
  }
}

/* ---------- Event wiring ---------- */
function bindPlayer(){
  // controls auto-hide
  ["pointermove", "pointerdown", "keydown"].forEach(ev => stage.addEventListener(ev, poke));
  video.addEventListener("pause", () => stage.classList.add("paused"));
  video.addEventListener("play", () => stage.classList.remove("paused"));
  video.addEventListener("waiting", () => { if (current && ov.hidden) overlay({spinner:true, clear:true}); });
  video.addEventListener("playing", () => { if (ov.classList.contains("clear")) hideOverlay(); });

  // timeline
  seek.addEventListener("pointerdown", () => { dragging = true; });
  ["pointerup", "change", "blur"].forEach(ev => seek.addEventListener(ev, () => { dragging = false; }));
  seek.addEventListener("input", () => { video.currentTime = Math.min(+seek.value, +seek.max); updateBar(); });
  $("#lv").onclick = () => { const i = isLive() && liveInfo(); if (i && i.behind > 6){ video.currentTime = i.edge; video.play().catch(() => {}); } };

  // buttons
  $("#pp").onclick = togglePlay;
  $("#mute").onclick = () => { video.muted = !video.muted; };
  $("#vol").oninput = e => { video.volume = +e.target.value; video.muted = false; };
  $("#fs").onclick = fullscreen;
  $("#rl").onclick = () => { if (!current) return; const b = $("#rl"); b.classList.add("spinning"); setTimeout(() => b.classList.remove("spinning"), 900); start(current, current.via); };
  if (document.pictureInPictureEnabled) $("#pip").hidden = false;
  $("#pip").onclick = () => document.pictureInPictureElement ? document.exitPictureInPicture() : video.requestPictureInPicture().catch(() => {});
  qbtn.onclick = e => { e.stopPropagation(); buildMenu(); menu.hidden = !menu.hidden; };
  document.addEventListener("click", e => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });

  // volume is remembered
  video.addEventListener("volumechange", () => { $("#mute").innerHTML = ico(video.muted || !video.volume ? "muted" : "vol"); $("#vol").value = video.muted ? 0 : video.volume; store.set("dk:vol", {v: video.volume, m: video.muted}); });
  $("#mute").innerHTML = ico("vol");
  const sv = store.get("dk:vol", null); if (sv){ video.volume = sv.v; video.muted = !!sv.m; }

  // fullscreen and rotation: turning the phone sideways opens full screen, turning back closes it
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement){ try{ screen.orientation.unlock(); }catch{} } });
  matchMedia("(orientation:landscape) and (max-height:500px)").addEventListener("change", e => { if (e.matches && current && !isFs()) enterFs(); else if (!e.matches && isFs()) exitFs(); });

  // mouse: click = play/pause, double click = fullscreen. Touch is handled below.
  let lastType = "mouse";
  stage.addEventListener("pointerdown", e => { lastType = e.pointerType; });
  video.addEventListener("click", () => { if (lastType === "mouse") togglePlay(); else poke(); });
  video.addEventListener("dblclick", () => { if (lastType === "mouse") fullscreen(); });

  // touch gestures: swipe up/down = fullscreen, double tap sides = 10 sec, double tap middle = pause, pinch = fill/fit
  let tStart = null, lastTap = {t:0, x:0}, pinch0 = 0, pinchNow = 0;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const flash = e => { e.classList.remove("show"); void e.offsetWidth; e.classList.add("show"); };
  const onControls = e => e.target.closest(".ctl,.menu,.ov button,.tb");
  stage.addEventListener("touchstart", e => {
    if (onControls(e)){ tStart = null; return; }
    if (e.touches.length === 2){ pinch0 = pinchNow = dist(e.touches); tStart = null; return; }
    const t = e.touches[0]; tStart = {x:t.clientX, y:t.clientY, t:Date.now()};
  }, {passive:true});
  stage.addEventListener("touchmove", e => { if (pinch0 && e.touches.length === 2) pinchNow = dist(e.touches); }, {passive:true});
  stage.addEventListener("touchend", e => {
    if (pinch0){
      if (e.touches.length < 2){ const r = pinchNow / pinch0; if (r > 1.2) stage.classList.add("cover"); else if (r < .85) stage.classList.remove("cover"); pinch0 = 0; }
      return;
    }
    if (!tStart) return;
    const t = e.changedTouches[0], dx = t.clientX - tStart.x, dy = t.clientY - tStart.y, dt = Date.now() - tStart.t; tStart = null;
    if (Math.abs(dy) > 60 && Math.abs(dy) > 1.5 * Math.abs(dx) && dt < 700){
      if (dy < 0 && !isFs()) enterFs(); else if (dy > 0 && isFs()) exitFs();
      return;
    }
    if (Math.hypot(dx, dy) > 12 || dt > 300) return;
    const now = Date.now();
    if (now - lastTap.t < 320 && Math.abs(t.clientX - lastTap.x) < 70){
      const rect = stage.getBoundingClientRect(), p = (t.clientX - rect.left) / rect.width;
      if (p < .35){ jump(-10); flash($("#tapL")); } else if (p > .65){ jump(10); flash($("#tapR")); } else togglePlay();
      lastTap.t = 0;
    } else { lastTap = {t:now, x:t.clientX}; poke(); }
  }, {passive:true});

  setInterval(() => { updateBar(); watchdog(); }, 500);
}
