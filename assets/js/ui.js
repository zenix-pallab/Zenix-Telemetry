"use strict";
/* ==========================================================================
   Zenix Telemetry — ui.js
   Channel list, search, filters, country picker, tabs, favorites, refresh.
   ========================================================================== */

const list = $("#list");
let filtered = [], shown = 0, tab = "all", searchToks = [], sinfo = null, sugg = null;
let F = {co:"", ca:"", ...store.get("dk:f", {})};          // selected country and category
const favs = new Set(store.get("dk:favs", []));
let recent = store.get("dk:recent", []);
const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) renderMore(); }, {rootMargin:"400px"});

/* ---------- Channel rows ---------- */
function avatar(c, big){
  const d = el("div", "av" + (big ? " lg" : ""));
  let h = 0; for (const ch of c.name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  d.style.setProperty("--h", h);
  d.textContent = c.name.replace(/[^\p{L}\p{N} ]/gu, "").split(" ").filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "TV";
  if (c.logo){ const i = new Image(); i.alt = ""; i.referrerPolicy = "no-referrer"; i.onload = () => { d.textContent = ""; d.classList.add("has"); d.append(i); }; i.src = c.logo; }
  return d;
}
const subText = c => { const g = nowOf(c); return g && g.now ? `Now: ${g.now.t}` : `${c.country.flag} ${c.country.name}, ${c.cats[0]}`; };

function paintRow(c){
  if (!c.el) return;
  const dead = isDead(c); c.el.classList.toggle("dead", !!dead);
  const n = c.el.querySelector(".n"), tag = n.querySelector(".off");
  if (dead && !tag) n.append(el("span", "off", "Offline")); else if (!dead && tag) tag.remove();
}
function setName(c){
  // highlight every typed word, not only the first
  const hits = searchToks.map(t => [c.nl.indexOf(t), t.length]).filter(h => h[0] >= 0).sort((a, b) => a[0] - b[0]);
  const parts = []; let at = 0;
  for (const [i, n] of hits){
    if (i < at) continue;
    parts.push(c.name.slice(at, i), el("mark", null, c.name.slice(i, i + n))); at = i + n;
  }
  parts.push(c.name.slice(at)); c.nm.replaceChildren(...parts);
}
function buildRow(c){
  const li = el("li", "ch"); li.setAttribute("role", "option"); li.tabIndex = 0;
  const t = el("div", "t"), n = el("div", "n"), nm = el("span", "nm"), s = el("div", "s");
  n.append(nm); t.append(n, s);
  const b = el("button", "ib ghost"); b.type = "button"; b.innerHTML = ico("star", 18); b.setAttribute("aria-label", `Favorite ${c.name}`);
  b.onclick = e => { e.stopPropagation(); toggleFav(c); };
  li.append(avatar(c), t, b);
  li.onclick = () => start(c);
  li.onkeydown = e => {
    if (e.target !== li) return;
    if (e.key === "Enter" || e.key === " "){ e.preventDefault(); start(c); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp"){
      e.preventDefault(); const dn = e.key === "ArrowDown"; let x = dn ? li.nextElementSibling : li.previousElementSibling;
      while (x && !x.classList.contains("ch")) x = dn ? x.nextElementSibling : x.previousElementSibling;
      x?.focus();
    }
  };
  c.el = li; c.star = b; c.sub = s; c.nm = nm; li._new = true;
  return li;
}
// Rows are built once and reused, so changing a filter never makes the whole list flicker
function row(c){
  const li = c.el || buildRow(c);
  if (c === current) li.setAttribute("aria-selected", "true"); else li.removeAttribute("aria-selected");
  c.star.setAttribute("aria-pressed", favs.has(c.url));
  c.sub.textContent = subText(c); setName(c); paintRow(c);
  return li;
}
function renderMore(){
  list.querySelector(".moreli")?.remove();
  const frag = document.createDocumentFragment(); let k = 0;
  for (const c of filtered.slice(shown, shown + PAGE)){
    const li = row(c);
    if (li._new){
      li._new = false;
      if (k < 12){ li.style.setProperty("--i", k++); li.classList.add("in"); li.addEventListener("animationend", () => li.classList.remove("in"), {once:true}); }
    }
    frag.append(li);
  }
  shown += PAGE; list.append(frag);
  if (shown < filtered.length){ const li = el("li", "moreli"); li.style.height = "1px"; list.append(li); io.observe(li); }
}
function note(html, btn){
  const li = el("li", "note"); li.innerHTML = html;
  if (btn){ const b = el("button", "btn", btn[0]); b.type = "button"; b.onclick = btn[1]; li.append(b); }
  list.append(li);
}
function skeleton(){ list.innerHTML = Array.from({length:8}, () => '<li class="sk"><i></i><div><i style="width:60%"></i><i style="width:35%"></i></div></li>').join(""); }

/* ---------- Search and filtering ---------- */
// Searching looks in every country. Names starting with the word come first, then words inside names, then country or category matches.
function rankSearch(){
  const t0 = searchToks[0], out = [];
  for (const c of channels){
    if (!searchToks.every(t => c.hay.includes(t))) continue;
    const i = c.nl.indexOf(t0), s = i === 0 ? 0 : (i > 0 && c.nl[i - 1] === " ") ? 1 : i > 0 ? 2 : 3;
    out.push([s, c.country.code === F.co ? 0 : 1, c]);
  }
  if (!out.length){               // forgive missing or extra spaces: "aajtak" finds "Aaj Tak"
    const q = searchToks.join("");
    for (const c of channels) if ((c.sq ??= c.nl.replace(/[^\p{L}\p{N}]/gu, "")).includes(q)) out.push([0, c.country.code === F.co ? 0 : 1, c]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].name.localeCompare(b[2].name));
  return out.map(x => x[2]);
}
function applyFilters(){
  searchToks = $("#q").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = searchToks.length > 0; let base;
  if (tab === "recent") base = recent.map(u => byUrl.get(u)).filter(Boolean);
  else if (tab === "fav") base = channels.filter(c => favs.has(c.url));
  else if (searching) base = rankSearch();
  else base = channels.filter(c => (!F.co || c.country.code === F.co) && (!F.ca || c.cats.includes(F.ca)));
  if (tab !== "all" && searching) base = base.filter(c => searchToks.every(t => c.hay.includes(t)));
  filtered = base;
  io.disconnect(); shown = 0; list.replaceChildren(); list.scrollTop = 0; $("aside").scrollTop = 0;
  drawFilters(searching);
  if (!filtered.length){
    if (tab === "recent" && !searching) note("<b>Nothing watched yet</b>Channels you watch will show up here.");
    else if (tab === "fav" && !searching) note("<b>No favorites yet</b>Tap the star on any channel to save it here.");
    else note("<b>No channels found</b>Try a different spelling, or clear the search and filters.", ["Clear all", clearAll]);
    return;
  }
  renderMore();
}
// Quick picks under an empty, focused search box: recent searches first, then popular words
function drawSuggest(){
  const q = $("#q"), show = document.activeElement === q && !q.value.trim();
  sugg.hidden = !show;
  if (!show) return;
  const past = store.get("dk:q", []);
  const words = [...new Set([...past, "News", "Sports", "Movies", "Music", "Kids"])].slice(0, 8);
  sugg.replaceChildren(...words.map(w => {
    const b = el("button", past.includes(w) ? "sg past" : "sg", w); b.type = "button";
    b.onpointerdown = e => e.preventDefault();          // keep the keyboard open
    b.onclick = () => { q.value = w; q.dispatchEvent(new Event("input")); };
    return b;
  }));
}
function rememberSearch(){
  const v = $("#q").value.trim();
  if (v.length > 1) store.set("dk:q", [v, ...store.get("dk:q", []).filter(x => x.toLowerCase() !== v.toLowerCase())].slice(0, 5));
}
function drawFilters(searching){
  $("#frow").hidden = tab !== "all" || searching;
  const showInfoLine = tab === "all" && searching;
  sinfo.hidden = !showInfoLine;
  if (showInfoLine) sinfo.textContent = `${filtered.length.toLocaleString()} result${filtered.length === 1 ? "" : "s"} across all countries`;
  const c0 = cos.find(x => x.code === F.co);
  $("#clabel").textContent = c0 ? `${c0.flag} ${c0.name}` : "All countries";
  const counts = new Map();
  for (const c of channels) if (!F.co || c.country.code === F.co) for (const k of c.cats) counts.set(k, (counts.get(k) || 0) + 1);
  if (F.ca && !counts.has(F.ca)) F.ca = "";
  const rank = k => { const i = CAT_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  const keys = [...counts.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const box = $("#cats"), sig = keys.join("|");
  if (box.dataset.sig !== sig){            // rebuild only when the set of categories changes, so the row never jumps
    box.dataset.sig = sig; box.replaceChildren();
    for (const k of ["", ...keys]){
      const b = el("button", "cat", k || "All"); b.type = "button"; b.dataset.k = k;
      b.onclick = () => { F.ca = k; saveF(); }; box.append(b);
    }
  }
  for (const b of box.children) b.setAttribute("aria-pressed", b.dataset.k === F.ca);
}
function saveF(){ store.set("dk:f", F); applyFilters(); }
function clearAll(){ const q = $("#q"); q.value = ""; q.dispatchEvent(new Event("input")); F.co = F.ca = ""; saveF(); }
function reveal(c){
  if (filtered.indexOf(c) < 0) return;
  while (filtered.indexOf(c) >= shown) renderMore();
  c.el?.scrollIntoView({block:"nearest", behavior:"smooth"});
}

/* ---------- Favorites ---------- */
function pop(b){ if (!b) return; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); setTimeout(() => b.classList.remove("pop"), 650); }
function favLabel(){
  const t = favs.size ? `Favorites (${favs.size})` : "Favorites";
  $("#tabFav").textContent = t; const nb = $("#navBadge"); nb.hidden = !favs.size; nb.textContent = favs.size;
  moveInd();
}
function toggleFav(c){
  favs.has(c.url) ? favs.delete(c.url) : favs.add(c.url);
  store.set("dk:favs", [...favs]); favLabel();
  c.star?.setAttribute("aria-pressed", favs.has(c.url)); pop(c.star);
  if (c === current){ syncFav(); pop($("#fav")); }
  if (tab === "fav") applyFilters();
}
function syncFav(){
  const on = current && favs.has(current.url);
  $("#fav").setAttribute("aria-pressed", !!on); $("#fav").setAttribute("aria-label", on ? "Remove from favorites" : "Add to favorites");
  $("#favT").textContent = on ? "Saved" : "Favorite";
}

/* ---------- Country picker: India pinned on top, then A to Z (India included) ---------- */
function renderCountries(q = ""){
  const box = $("#cl"), ql = q.trim().toLowerCase(); box.replaceChildren();
  const item = (code, label, n) => {
    const b = el("button", "ci"); b.type = "button"; b.setAttribute("aria-pressed", F.co === code);
    b.append(el("span", null, label), el("em", null, n.toLocaleString()));
    b.onclick = () => { F.co = code; F.ca = ""; saveF(); closeDialog($("#dC")); }; box.append(b);
  };
  if (!ql){
    item("", "🌐 All countries", channels.length);
    const i = cos.find(x => x.code === "IN"); if (i) item("IN", `${i.flag} ${i.name}`, i.n);
    box.append(el("div", "sep", "A to Z"));
  }
  for (const x of cos) if (!ql || x.name.toLowerCase().includes(ql)) item(x.code, `${x.flag} ${x.name}`, x.n);
}

/* ---------- Tabs and sliding indicators ---------- */
function ensureInd(){ for (const sel of [".tabs", ".bnav"]){ const c = $(sel); if (!c.querySelector(".ind")) c.append(el("span", "ind")); } }
function moveInd(){
  const tabs = $(".tabs"), nav = $(".bnav");
  const place = (box, fn) => {
    if (!box.offsetParent) return;
    const b = box.querySelector('button[aria-pressed="true"]'); if (!b) return;
    fn(b);
    if (!box.classList.contains("ready")) requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("ready")));
  };
  place(tabs, b => { tabs.style.setProperty("--x", b.offsetLeft + "px"); tabs.style.setProperty("--w", b.offsetWidth + "px"); });
  place(nav, b => nav.style.setProperty("--x", (b.offsetLeft + b.offsetWidth / 2 - 30) + "px"));
}
function setTab(t){
  tab = t; $$(".tabs button,.bnav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === t));
  moveInd(); applyFilters();
}

/* ---------- Refresh the channel list ---------- */
async function refreshList(){
  const b = $("#rfl"); if (b.classList.contains("spinning")) return; b.classList.add("spinning");
  try{
    const m = ingest(await getPlaylist(true)); if (F.co && !m.has(F.co)) F.co = "";
    favLabel(); applyFilters(); toast(`Channel list updated: ${channels.length.toLocaleString()} channels`);
  }catch{ toast("Couldn't refresh. Check your connection."); }
  b.classList.remove("spinning");
}

/* ---------- Event wiring ---------- */
function bindUI(){
  sinfo = el("div", "sinfo"); sinfo.hidden = true; $(".head").append(sinfo);
  sugg = el("div", "sugg"); sugg.hidden = true; $(".head").append(sugg);
  for (const ev of ["focus", "input"]) $("#q").addEventListener(ev, drawSuggest);
  $("#q").addEventListener("blur", () => setTimeout(drawSuggest, 150));
  list.addEventListener("click", rememberSearch, true);

  // every search box: clear button, "has text" state, Enter closes the keyboard
  for (const w of $$(".search")){
    const i = $("input", w), b = $(".sclear", w);
    const sync = () => { w.classList.toggle("has", !!i.value); if (b) b.hidden = !i.value; };
    i.addEventListener("input", sync);
    i.addEventListener("keydown", e => { if (e.key === "Enter") i.blur(); });
    if (b) b.onclick = () => { i.value = ""; sync(); i.dispatchEvent(new Event("input")); i.focus(); };
    sync();
  }
  $("#q").addEventListener("input", debounce(applyFilters, 120));

  // phone header: the search icon expands a full-width search bar
  const top = $("#top");
  $("#sopen").onclick = () => { top.classList.add("searching"); $("#q").focus(); };
  $("#sback").onclick = () => { const q = $("#q"); q.value = ""; q.dispatchEvent(new Event("input")); q.blur(); top.classList.remove("searching"); };
  $("#q").addEventListener("blur", () => setTimeout(() => { if (mobileQ.matches && !$("#q").value && document.activeElement !== $("#q")) top.classList.remove("searching"); }, 180));

  // tabs, categories, countries, refresh
  $$(".tabs button,.bnav button").forEach(b => b.onclick = () => setTab(b.dataset.tab));
  $("#cats").addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)){ e.currentTarget.scrollLeft += e.deltaY; e.preventDefault(); } }, {passive:false});
  $("#cbtn").onclick = () => { $("#cq").value = ""; $("#cq").dispatchEvent(new Event("input")); renderCountries(); openDialog($("#dC")); };
  $("#cq").addEventListener("input", e => renderCountries(e.target.value));
  $("#rfl").onclick = refreshList;

  // channel actions
  $("#prev").onclick = () => step(-1); $("#next").onclick = () => step(1);
  $("#fav").onclick = () => current && toggleFav(current);
                                      }
