#!/usr/bin/env node
/** Copy bundled ADRC pubs/grants JSON to public/ for live refresh on GitHub Pages. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, "src/data/adrcPublicationsGrants.json");
const dest = path.join(root, "public/data/adrcPublicationsGrants.json");

if (!fs.existsSync(src)) {
  console.warn("copy-adrc-feed: source missing, skipping");
  process.exit(0);
}
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
console.log("Copied adrcPublicationsGrants.json → public/data/");