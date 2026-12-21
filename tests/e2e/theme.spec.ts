import { expect, test } from "@playwright/test";

const MOODS = [
  "bahagia",
  "senang",
  "bersyukur",
  "biasa",
  "lelah",
  "cemas",
  "kesal",
  "sedih",
  "berat",
];

test("tema terang: 9 kartu mood memakai latar mood", async ({ page }) => {
  await page.goto("/dev/ui");

  await expect(page.locator("li[data-mood]")).toHaveCount(9);
  for (const mood of MOODS) {
    await expect(page.getByTestId(`mood-${mood}`)).toContainText(mood);
  }

  // senang: --m-bg #F9D5E0
  await expect(page.getByTestId("mood-senang")).toHaveCSS("background-color", "rgb(249, 213, 224)");
  // garis tepi terang = --line #2A1F24
  await expect(page.getByTestId("mood-berat")).toHaveCSS("border-top-color", "rgb(42, 31, 36)");
});

test("tema malam: latar kartu gelap, warna mood lewat garis tepi", async ({ page }) => {
  await page.goto("/dev/ui?tema=malam");

  await expect(page.locator("li[data-mood]")).toHaveCount(9);
  // latar tetap --card malam #2C2F55
  await expect(page.getByTestId("mood-senang")).toHaveCSS("background-color", "rgb(44, 47, 85)");
  // garis tepi = --m-accent malam berat #9DB3DA
  await expect(page.getByTestId("mood-berat")).toHaveCSS("border-top-color", "rgb(157, 179, 218)");
});
