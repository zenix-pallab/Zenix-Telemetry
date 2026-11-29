"use strict";
/* ==========================================================================
   Zenix Telemetry — playlist.js
   Download, cache and parse the channel list.
   ========================================================================== */

let channels = [], byUrl = new Map(), cos = [];
const regions = (() => { try{ return new Intl.DisplayNames(["en"], {type:"region"}); }catch{ return null; } })();
const isDead = c => c.deadAt && Date.now() - c.deadAt < DEAD_MS;

function country(code){
  if (!code) return {code:"??", name:"International", flag:"🌐"};
  let c = code.toUpperCase(); if (c === "UK") c = "GB";
  let name = c; try{ name = regions?.of(c) || c; }catch{}
  const flag = /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0))) : "🌐";
  return {code:c, name, flag};
}

function parse(text){
  const out = []; let m = null;
  for (const raw of text.split(/\r?\n/)){
    const l = raw.trim();
    if (l.startsWith("#EXTINF")){
      const a = k => (l.match(new RegExp(k + '="([^"]*)"')) || [])[1] || "";
      const id = a("tvg-id").split("@")[0];
      const cats = (a("group-title") || "Others").split(";").map(s => s.trim()).filter(Boolean).map(s => CAT_NAME[s] || s);
      const name = l.slice(l.lastIndexOf(",") + 1).trim() || "Untitled";
      const ctry = country((id.match(/\.([a-z]{2,3})$/i) || [])[1] || "");
      m = { name, logo: a("tvg-logo"), epgId: id, cats: cats.length ? cats : ["Others"], country: ctry,
            nl: name.toLowerCase() };
      m.hay = `${m.nl} ${ctry.name.toLowerCase()} ${m.cats.join(" ").toLowerCase()}`;   // text searched by the search box
      if (m.cats.includes("XXX")) m = null;
    } else if (l && l[0] !== "#" && m){ out.push({...m, url:l}); m = null; }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric:true}));
}

// Reuse the saved copy for 6 hours so the app opens instantly on slow connections
async function getPlaylist(force){
  const c = await idb.get("pl");
  if (!force && c && Date.now() - c.t < PLAYLIST_TTL) return c.text;
  try{
    const r = await fetch(PLAYLIST); if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text(); idb.set("pl", {t:Date.now(), text}); return text;
  }catch(e){ if (c && !force) return c.text; throw e; }
}

// Parse the playlist and build the country index. Keeps `current` pointing at the same channel.
function ingest(text){
  const prev = current?.url;
  channels = parse(text); byUrl = new Map(channels.map(c => [c.url, c]));
  const m = new Map();
  for (const c of channels){ const e = m.get(c.country.code) || {...c.country, n:0}; e.n++; m.set(c.country.code, e); }
  cos = [...m.values()].sort((a, b) => a.code === "??" ? 1 : b.code === "??" ? -1 : a.name.localeCompare(b.name));
  if (prev && byUrl.has(prev)) current = byUrl.get(prev);
  return m;
}
