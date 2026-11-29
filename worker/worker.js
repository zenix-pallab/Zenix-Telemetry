// Zenix Telemetry Worker (Cloudflare Workers; the free plan is enough for personal use)
//
//   GET /epg?cc=IN        -> TV guide (XMLTV, gzip) for a country, with CORS
//   GET /proxy?url=<url>  -> fetches a stream for the browser, adds CORS, rewrites .m3u8 links
//
// ALLOWED_ORIGINS: only these websites may use the Worker. Add your own domain here if you
// have one. Leave the list empty ([]) to allow any website (not recommended).
const ALLOWED_ORIGINS = [
  "https://zenix-telemetry.vercel.app",
  "http://localhost:3000",     // local testing (npx serve, etc.)
  "http://127.0.0.1:3000",
  "http://localhost:8080"
];

const EPG_BASE = "https://epgshare01.online/epgshare01/epg_ripper_";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 VLC/3.0.20";

const cors = origin => ({
  "Access-Control-Allow-Origin": origin || "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Content-Type",
  "Vary": "Origin"
});

export default {
  async fetch(req) {
    const origin = req.headers.get("Origin") || "";
    if (ALLOWED_ORIGINS.length && origin && !ALLOWED_ORIGINS.includes(origin))
      return new Response("Forbidden", { status: 403 });
    const C = cors(origin);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: C });

    const u = new URL(req.url);
    try {
      if (u.pathname === "/epg") return await epg(u, C);
      if (u.pathname === "/proxy") return await proxy(req, u, C);
    } catch (e) {
      return new Response("Upstream error", { status: 502, headers: C });
    }
    return new Response("Zenix Telemetry worker is running.", { headers: C });
  }
};

// Some countries are published as ...1.xml.gz, others as ...2.xml.gz (for example US2, CA2), so try both.
async function epg(u, C) {
  const cc = (u.searchParams.get("cc") || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return new Response("Bad country", { status: 400, headers: C });
  for (const n of ["1", "2"]) {
    const r = await fetch(`${EPG_BASE}${cc}${n}.xml.gz`, {
      headers: { "User-Agent": UA },
      cf: { cacheEverything: true, cacheTtl: 6 * 3600 }
    });
    if (r.ok)
      return new Response(r.body, {
        headers: { ...C, "Content-Type": "application/gzip", "Cache-Control": "public, max-age=21600" }
      });
  }
  return new Response("No guide for this country", { status: 404, headers: C });
}

async function proxy(req, u, C) {
  let target;
  try { target = new URL(u.searchParams.get("url")); }
  catch { return new Response("Bad url", { status: 400, headers: C }); }
  if (!/^https?:$/.test(target.protocol) || isPrivate(target.hostname))
    return new Response("Blocked", { status: 403, headers: C });

  const h = new Headers({ "User-Agent": UA, "Cache-Control": "no-cache" });
  const range = req.headers.get("Range"); if (range) h.set("Range", range);
  const r = await fetch(target.href, { headers: h, redirect: "follow", cf: { cacheTtl: 0 } });

  const ct = r.headers.get("Content-Type") || "";
  const out = new Headers(C);
  for (const k of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges"])
    if (r.headers.get(k)) out.set(k, r.headers.get(k));

  // Video, audio and image data goes straight through without buffering
  const binary = /^(video|audio|image|font)\//i.test(ct) || /\.(ts|m4s|mp4|aac|m4a|mp3|key|jpe?g|png)$/i.test(target.pathname);
  if (binary) return new Response(r.body, { status: r.status, headers: out });

  // Anything else may be a playlist (even with a wrong content type or no .m3u8 in the link), so look inside
  const buf = await r.arrayBuffer();
  const head = new TextDecoder().decode(buf.slice(0, 16)).trimStart();
  if (head.startsWith("#EXTM3U")) {
    const text = new TextDecoder().decode(buf);
    return new Response(rewrite(text, r.url || target.href, u.origin), {
      status: r.status,
      headers: { ...C, "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "no-store, no-cache, must-revalidate" }
    });
  }
  out.delete("Content-Length");
  return new Response(buf, { status: r.status, headers: out });
}

// Make every link inside an .m3u8 go back through this worker
function rewrite(text, base, origin) {
  const px = a => `${origin}/proxy?url=${encodeURIComponent(new URL(a, base).href)}`;
  return text.split(/\r?\n/).map(l => {
    const t = l.trim();
    if (!t) return l;
    if (t.startsWith("#")) return l.replace(/URI="([^"]+)"/g, (_, a) => `URI="${px(a)}"`);
    return px(t);
  }).join("\n");
}

// Basic protection so the proxy can't be used to reach private/internal addresses
function isPrivate(host) {
  host = host.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return true;
  if (host.includes(":")) return host === "::1" || /^(fc|fd|fe80)/.test(host.replace(/^\[/, ""));
  return false;
}
