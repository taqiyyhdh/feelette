import { type BrowserContext, expect, test } from "@playwright/test";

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

// MOOD-4: tema dari cookie fl_theme (tanpa login: /masuk ikut tema)
test.describe("tema dari cookie fl_theme", () => {
  const setThemeCookie = (context: BrowserContext, baseURL: string | undefined, value: string) =>
    context.addCookies([{ name: "fl_theme", value, url: baseURL ?? "" }]);

  test("tema malam sudah ada di HTML pertama dari server (tanpa kedipan)", async ({
    page,
    context,
    baseURL,
  }) => {
    await setThemeCookie(context, baseURL, "dark");
    const html = await (await page.request.get("/masuk")).text();
    expect(html).toMatch(/<html[^>]*data-theme="dark"/);

    await page.goto("/masuk");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1f2140");
  });

  test("tema terang tetap terang walau perangkat memakai tema gelap", async ({
    page,
    context,
    baseURL,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await setThemeCookie(context, baseURL, "light");
    await page.goto("/masuk");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("ikuti sistem: dipasang sebelum tampil dan mengikuti perubahan perangkat", async ({
    page,
    context,
    baseURL,
  }) => {
    await setThemeCookie(context, baseURL, "system");
    // server tidak tahu tema perangkat: atribut dipasang skrip inline, bukan oleh React
    const html = await (await page.request.get("/masuk")).text();
    expect(html).toMatch(/<html[^>]*data-theme-mode="system"/);
    expect(html).not.toMatch(/<html[^>]*data-theme="/);

    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/masuk");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("tanpa cookie dianggap ikuti sistem", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/masuk");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
