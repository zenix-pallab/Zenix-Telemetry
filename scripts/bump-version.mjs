#!/usr/bin/env node
// Sets one version number everywhere, so the pages, their files and the service worker always agree.
//
//   node scripts/bump-version.mjs 2.3.0
//
// It changes: VERSION in assets/js/config.js and the version inside sw.js, and every "?v=..." in the .html files and site.webmanifest.
// The ?v= number makes browsers fetch fresh CSS and JS (they are cached for a year), and a new sw.js
// makes returning visitors see "A new version is ready. Tap to update." Then commit and push.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version || "")){
  console.error("Usage: node scripts/bump-version.mjs 2.3.0");
  process.exit(1);
}

const edit = (file, change) => {
  const path = join(root, file), before = readFileSync(path, "utf8"), after = change(before);
  if (before !== after){ writeFileSync(path, after); console.log("updated", file); }
};

edit("assets/js/config.js", s => s.replace(/const VERSION = "[\d.]+";/, `const VERSION = "${version}";`));
edit("sw.js", s => s.replace(/const V = "[\d.]+";/, `const V = "${version}";`));
for (const file of readdirSync(root).filter(n => n.endsWith(".html")))
  edit(file, s => s.replace(/\?v=[\d.]+/g, `?v=${version}`));

edit("site.webmanifest", s => s.replace(/\?v=[\d.]+/g, `?v=${version}`));

console.log(`Version is now ${version}.`);
