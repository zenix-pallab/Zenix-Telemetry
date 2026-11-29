"use strict";
/* ==========================================================================
   Zenix Telemetry — guide.js
   Program guide (EPG): download via the Worker, match to channels, show details.
   ========================================================================== */

const epgData = new Map();
const norm = s => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const norm2 = s => norm((s || "").replace(/\b(hd|sd|fhd|uhd|4k|tv|channel)\b/gi, ""));
const clean = s => (s || "").replace(/\s*[\(\[][^\)\]]*[\)\]]/g, "");
const core = s => norm(clean((s || "").replace(/\.[a-z]{2,3}(@.*)?$/i, ""))).replace(/fhd|uhd|hd|sd|4k/g, "");
const dec = s => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'");
const xt = s => {
  const m = (s || "").match(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*([+-])?(\d\d)?(\d\d)?/); if (!m) return 0;
  const off = m[7] ? (m[7] === "-" ? -1 : 1) * (+m[8] * 60 + +m[9]) : 0;
  return Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - off * 60000;
};
const textual = k => /\p{L}/u.test(k || "") ? k : "";   // some guides use numeric category codes; hide those
const leftTxt = e => { const m = Math.max(1, Math.round((e - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min left` : `${m} min left`; };
const durTxt = p => { const m = Math.round((p.e - p.s) / 60000); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + m % 60 + " min" : ""}` : `${m} min`; };
const pctDone = p => Math.min(100, (Date.now() - p.s) / (p.e - p.s) * 100) + "%";

async function loadEPG(cc){
  if (!PROXY || cc === "??" || epgData.has(cc)) return;
  epgData.set(cc, "loading");
  try{
    const r = await fetch(`${PROXY}/epg?cc=${cc === "GB" ? "UK" : cc}`); if (!r.ok) throw new Error("HTTP " + r.status);
    const buf = new Uint8Array(await r.arrayBuffer());
    const txt = buf[0] === 0x1f && buf[1] === 0x8b ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : new TextDecoder().decode(buf);
    const progs = new Map(), names = new Map(), cores = new Map(), now = Date.now(), lim = now + 18 * 3600e3;
    const put = (k, id) => { if (k && !names.has(k)) names.set(k, id); };
    const putc = (v, id) => { const k = core(v); if (k && !cores.has(k)) cores.set(k, id); };
    for (const m of txt.matchAll(/<channel id="([^"]+)">([\s\S]*?)<\/channel>/g)){
      put(norm(m[1]), m[1]); put(norm2(m[1]), m[1]); putc(m[1], m[1]);
      for (const n of m[2].matchAll(/<display-name[^>]*>([^<]*)</g)){ const v = dec(n[1]); put(norm(v), m[1]); put(norm2(v), m[1]); putc(v, m[1]); }
    }
    for (const m of txt.matchAll(/<programme ([^>]*)>([\s\S]*?)<\/programme>/g)){
      const a = m[1], ch = /channel="([^"]*)"/.exec(a)?.[1], s = xt(/start="([^"]*)"/.exec(a)?.[1]), e = xt(/stop="([^"]*)"/.exec(a)?.[1]);
      if (!ch || e < now || s > lim) continue;
      const g = re => dec((m[2].match(re) || [])[1] || "").trim();
      const t = g(/<title[^>]*>([^<]*)</); if (!t) continue;
      (progs.get(ch) || progs.set(ch, []).get(ch)).push({s, e, t, d:g(/<desc[^>]*>([^<]*)</).slice(0, 600), k:g(/<category[^>]*>([^<]*)</)});
    }
    for (const a of progs.values()) a.sort((x, y) => x.s - y.s);
    epgData.set(cc, {progs, names, cores, bgs:new Map()}); refreshGuide();
  }catch{ epgData.set(cc, "none"); refreshGuide(); }
}

/* ---------- Matching a channel to a guide entry ---------- */
const bg = s => { const m = new Map(); for (let i = 0; i < s.length - 1; i++){ const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
const dice = (A, a, B, b) => { if (a.length < 2 || b.length < 2) return 0; let x = 0; for (const [g, n] of A) x += Math.min(n, B.get(g) || 0); return 2 * x / (a.length + b.length - 2); };
function nearest(c, d){
  const qs = [core(c.epgId), core(clean(c.name))].filter(Boolean).map(q => [q, bg(q)]), out = [];
  for (const [k, id] of d.cores){
    if (!d.progs.has(id)) continue;
    const B = d.bgs.get(k) || d.bgs.set(k, bg(k)).get(k); let best = 0;
    for (const [q, A] of qs) best = Math.max(best, dice(A, q, B, k));
    out.push({id, score: best});
  }
  out.sort((a, b) => b.score - a.score);
  const seen = new Set(); return out.filter(o => !seen.has(o.id) && seen.add(o.id)).slice(0, 5);
}
function guideFor(c, fuzzy){
  const d = epgData.get(c.country.code); if (!d || typeof d === "string") return null;
  if (c._k === undefined){
    c._k = null;
    const base = c.epgId.replace(/\.[a-z]{2,3}$/i, "");
    for (const v of [c.epgId, base, clean(c.name)]){
      const k = d.names.get(norm(v)) || d.names.get(norm2(v)) || d.cores.get(core(v));
      if (k && d.progs.has(k)){ c._k = k; break; }
    }
  }
  if (c._k) return d.progs.get(c._k);
  if (!fuzzy) return null;
  if (c._kf === undefined){ const n = nearest(c, d); c._kf = n[0] && n[0].score >= .82 ? n[0].id : null; }
  return c._kf ? d.progs.get(c._kf) : null;
}
function nowOf(c, fuzzy){
  const arr = guideFor(c, fuzzy); if (!arr) return null;
  const t = Date.now(), i = arr.findIndex(p => p.s <= t && t < p.e);
  if (i >= 0) return {now: arr[i], next: arr.slice(i + 1, i + 4)};
  const j = arr.findIndex(p => p.s > t);
  return j < 0 ? null : {now: null, next: arr.slice(j, j + 4)};
}

/* ---------- Program card + details sheet ---------- */
function showEPG(){
  const box = $("#show"), dlg = $("#dG"); box.hidden = true;
  const g = current && nowOf(current, true);
  if (!g){ if (dlg.open) closeDialog(dlg); return; }   // no schedule: show nothing at all
  const p = g.now || g.next[0];
  box.hidden = false;
  $("#showK").textContent = g.now ? "On now" : "Up next";
  $("#showT").textContent = p.t;
  $("#showWhen").textContent = g.now ? `${fmtT(p.s)} – ${fmtT(p.e)}  ·  ${leftTxt(p.e)}` : `Starts at ${fmtT(p.s)}`;
  $("#showBar").hidden = !g.now;
  if (g.now) $("#showB").style.width = pctDone(p);
  $("#showD").textContent = p.d || "";
  if (dlg.open) buildGuide();
}
function buildGuide(){
  const g = current && nowOf(current, true), box = $("#gB"); if (!g) return;
  $("#gK").textContent = `${current.country.flag} ${current.name}`;
  $("#gT").textContent = g.now ? "What's on now" : "Up next";
  box.replaceChildren();
  const p = g.now;
  if (p){
    const s = el("section", "gsec"); s.append(el("h3", null, "On now"), el("h4", null, p.t));
    s.append(el("span", "gmeta", `${fmtT(p.s)} – ${fmtT(p.e)}  (${durTxt(p)})  ·  ${leftTxt(p.e)}`));
    const bar = el("div", "bar"), i = document.createElement("i"); i.style.width = pctDone(p); bar.append(i); s.append(bar);
    if (textual(p.k)) s.append(el("span", "chip2", textual(p.k)));
    if (p.d) s.append(el("p", "gtext", p.d));
    box.append(s);
  }
  const up = (guideFor(current, true) || []).filter(q => q.s > Date.now()).slice(0, 8);
  if (up.length){
    const s = el("section", "gsec"), list = el("div", "sch"); s.append(el("h3", null, "Coming up"));
    for (const q of up){
      const r = el("div"), body = el("div");
      body.append(el("b", null, q.t), el("span", "gmeta", durTxt(q) + (textual(q.k) ? "  ·  " + textual(q.k) : "")));
      if (q.d) body.append(el("p", null, q.d));
      r.append(el("time", null, fmtT(q.s)), body); list.append(r);
    }
    s.append(list); box.append(s);
  }
  box.append(el("p", "gnote", "Times are in your local time. Program details come from a free community guide, so they may not always be accurate."));
}
function refreshGuide(){
  showEPG();
  for (const c of filtered.slice(0, shown)){ if (c.sub) c.sub.textContent = subText(c); paintRow(c); }
}
function bindGuide(){
  $("#show").onclick = () => { buildGuide(); openDialog($("#dG")); };
  $("#gX").onclick = () => closeDialog($("#dG"));
  setInterval(refreshGuide, 60000);
                                         }
