// Membuat ikon PWA di public/icons dari SVG motif logo (awan + kilau, layar /masuk).
// Dijalankan manual bila desain ikon berubah: `node scripts/generate-icons.mjs`.
// Memakai Chromium milik Playwright yang sudah terpasang, jadi tidak perlu library gambar.
// Warna disalin dari tokens.css tema terang: --page, --card, --line (ikon tidak bisa
// membaca variabel CSS).
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const PAGE = "#f9d5e0";
const CARD = "#fff6f9";
const LINE = "#2a1f24";

// path dari src/features/mood/components/Motif.tsx (kotak 24×24)
const CLOUD = "M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6-1.2A4.6 4.6 0 0 0 7 18z";
const SPARKLE =
  "M11 2.5c.8 5 2 6.3 7.5 7.5-5.5 1.2-6.7 2.5-7.5 7.5-.8-5-2-6.3-7.5-7.5 5.5-1.2 6.7-2.5 7.5-7.5z";

// scale: besar gambar relatif terhadap ikon. Ikon maskable dipotong sistem (lingkaran,
// squircle), jadi gambarnya harus muat di zona aman 80% tengah
function svg(scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%">
  <rect width="48" height="48" fill="${PAGE}"/>
  <g transform="translate(24 24) scale(${scale}) translate(-24 -24)"
     stroke="${LINE}" stroke-linejoin="round" stroke-linecap="round" fill="${CARD}">
    <g transform="translate(6.3 8.6) scale(0.72)" stroke-width="2"><path d="${SPARKLE}"/></g>
    <g transform="translate(11.3 14.1) scale(1.3)" stroke-width="1.15"><path d="${CLOUD}"/></g>
  </g>
</svg>`;
}

const ICONS = [
  { file: "icon-192.png", size: 192, scale: 1 },
  { file: "icon-512.png", size: 512, scale: 1 },
  { file: "icon-maskable-512.png", size: 512, scale: 0.78 },
  // iOS membulatkan sudut sendiri dan tidak memakai ikon maskable
  { file: "apple-touch-icon.png", size: 180, scale: 0.9 },
];

const outDir = fileURLToPath(new URL("../public/icons/", import.meta.url));
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, scale } of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;width:${size}px;height:${size}px">${svg(scale)}</body></html>`,
  );
  await page.screenshot({
    path: `${outDir}${file}`,
    clip: { x: 0, y: 0, width: size, height: size },
  });
  console.log(`dibuat public/icons/${file}`);
}
await browser.close();
