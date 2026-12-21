import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/dev/ui");
});

test("9 kartu mood menampilkan motif", async ({ page }) => {
  await expect(page.locator("li[data-mood] svg[data-motif]")).toHaveCount(9);
});

test("toggle berubah saat diklik", async ({ page }) => {
  const toggle = page.getByRole("switch", { name: /tema malam/ });
  await expect(toggle).not.toBeChecked();
  await toggle.click({ force: true });
  await expect(toggle).toBeChecked();
  await expect(page.getByRole("switch", { name: /sidik jari/ })).toBeDisabled();
});

test("dialog hapus terbuka lalu tertutup dengan escape", async ({ page }) => {
  await page.getByRole("button", { name: "buka dialog" }).click();
  const dialog = page.getByRole("alertdialog", { name: "hapus entri ini?" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("panel mood terbuka, mood bisa dipilih, tombol pakai menutup", async ({ page }) => {
  await page.getByRole("button", { name: "buka panel" }).click();
  const sheet = page.getByRole("dialog", { name: "pilih mood" });
  await expect(sheet).toBeVisible();

  const cemas = sheet.getByRole("button", { name: "cemas" });
  await cemas.click();
  await expect(cemas).toHaveAttribute("aria-pressed", "true");

  await sheet.getByRole("button", { name: "pakai" }).click();
  await expect(sheet).toBeHidden();
});
