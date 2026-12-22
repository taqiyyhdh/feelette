import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";

// halaman aplikasi wajib sesi (proxy.ts)
test.beforeEach(async ({ context, baseURL }) => {
  await signIn(context, baseURL);
});

// judul kalender = nama bulan, diawali "kalender" untuk pembaca layar
const TABS: { label: string; path: string; title: string | RegExp }[] = [
  { label: "kalender", path: "/kalender", title: /^kalender [a-z]+ \d{4}$/ },
  { label: "arsip", path: "/arsip", title: "arsip" },
  { label: "pengaturan", path: "/pengaturan", title: "pengaturan" },
  { label: "tulis", path: "/", title: "hari ini" },
];

test("berpindah antar halaman tab lewat navigasi bawah", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "navigasi utama" });
  await expect(nav).toBeInViewport();
  await expect(nav.getByRole("link", { name: "tulis" })).toHaveAttribute("aria-current", "page");

  for (const tab of TABS) {
    await nav.getByRole("link", { name: tab.label }).click();
    await expect(page).toHaveURL(tab.path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(tab.title);
    await expect(nav.getByRole("link", { name: tab.label })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(nav).toBeInViewport();
  }
});

test("alamat yang tidak ada menampilkan 404 bertema", async ({ page }) => {
  const response = await page.goto("/tidak-ada");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "halaman tidak ditemukan" })).toBeVisible();
  await page.getByRole("link", { name: "kembali" }).click();
  await expect(page).toHaveURL("/");
});
