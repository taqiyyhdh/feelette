import { expect, test } from "@playwright/test";

// aset PWA harus bisa diambil sebelum login (memasang aplikasi dari layar /masuk)
test("manifest, ikon, dan service worker tersedia tanpa login", async ({ request, page }) => {
  const manifest = await request.get("/manifest.webmanifest", { maxRedirects: 0 });
  expect(manifest.status()).toBe(200);
  const { icons, start_url, display } = await manifest.json();
  expect(start_url).toBe("/");
  expect(display).toBe("standalone");
  for (const { src } of icons) {
    const icon = await request.get(src, { maxRedirects: 0 });
    expect(icon.status()).toBe(200);
    expect(icon.headers()["content-type"]).toBe("image/png");
  }

  const sw = await request.get("/sw.js", { maxRedirects: 0 });
  expect(sw.status()).toBe(200);
  expect(sw.headers()["content-type"]).toContain("javascript");
  expect(sw.headers()["cache-control"]).toContain("no-cache");

  await page.goto("/masuk");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/icons/apple-touch-icon.png",
  );
});
