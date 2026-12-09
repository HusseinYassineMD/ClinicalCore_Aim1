#!/usr/bin/env node
/** Copy bundled ADRC pubs/grants JSON to public/ for live refresh on GitHub Pages. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, "src/data/adrcPublicationsGrants.json");
const dest = path.join(root, "public/data/adrcPublicationsGrants.json");
const refAdrc = path.join(root, "data/reference/adrc");

const copies = [
  [src, dest],
  [
    path.join(refAdrc, "adrcPayrollRoster.json"),
    path.join(root, "public/data/adrcPayrollRoster.json"),
  ],
  [
    path.join(refAdrc, "adrcPublicationKeywords.json"),
    path.join(root, "public/data/adrcPublicationKeywords.json"),
  ],
];

fs.mkdirSync(path.join(root, "public/data"), { recursive: true });
for (const [from, to] of copies) {
  if (!fs.existsSync(from)) {
    console.warn("copy-adrc-feed: missing", from);
    continue;
  }
  fs.copyFileSync(from, to);
  console.log("Copied →", path.relative(root, to));
}