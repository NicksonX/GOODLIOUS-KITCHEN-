#!/usr/bin/env node
// Downloads the licensed stock photos listed in src/config/image-sources.json
// into public/images/stock, so the site serves them itself (no hotlinking).
//
//   npm run images               download any missing photos
//   npm run images -- --force    download all of them again
//
// `npm run dev` runs this with --if-missing first. It never fails the dev
// server: if you're offline, the site shows branded placeholders instead.
// Commit the downloaded files so production builds don't depend on Unsplash or Pexels.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sources = JSON.parse(fs.readFileSync(path.join(root, "src/config/image-sources.json"), "utf8"));
const force = process.argv.includes("--force");
const quiet = process.argv.includes("--if-missing");

let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  // sharp is optional; files are saved as downloaded.
}

const missing = sources.filter((s) => force || !fs.existsSync(path.join(root, "public", s.file)));
if (missing.length === 0) {
  if (!quiet) console.log("All photos are already downloaded.");
  process.exit(0);
}

console.log(`Downloading ${missing.length} photo${missing.length === 1 ? "" : "s"}…`);
let failed = 0;
for (const photo of missing) {
  const dest = path.join(root, "public", photo.file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    const res = await fetch(photo.download, {
      redirect: "follow",
      headers: { "User-Agent": "goodlicious-site-setup (image download for self-hosting)" },
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) throw new Error(`unexpected content type ${type}`);
    let buffer = Buffer.from(await res.arrayBuffer());
    if (sharp) {
      // Cap the size and re-encode for the web. Next/Image makes responsive versions on top.
      buffer = await sharp(buffer).rotate().resize({ width: 1800, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    }
    fs.writeFileSync(dest, buffer);
    console.log(`  ✓ ${photo.file}  (${Math.round(buffer.length / 1024)} KB, ${photo.photographer} on ${photo.provider})`);
  } catch (err) {
    failed++;
    console.warn(`  ✗ ${photo.file}: ${err.message}`);
  }
}

if (failed) {
  console.warn(`\n${failed} photo${failed === 1 ? "" : "s"} didn't download. The site shows a placeholder for those. Run "npm run images" again when you're online.`);
}
// Always exit 0 so "npm run dev" still starts.
process.exit(0);
