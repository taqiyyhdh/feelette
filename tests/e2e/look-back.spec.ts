import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { signIn } from "./helpers/auth";
import { clearLookBack, LOOK_BACK_MONTH, seedLookBack } from "./helpers/look-back-data";

// kalender, rekap, setahun lalu, dan arsip memakai data fiktif yang sama (helpers/look-back-data),
// jadi berjalan berurutan; data dibuat sekali lalu dihapus di akhir
test.describe.configure({ mode: "serial" });

type Theme = "light" | "dark";
const THEMES: Theme[] = ["light", "dark"];

let lastYear = "";

test.beforeAll(async ({ browser }, testInfo) => {
  const context = await browser.newContext();
  const { supabase } = await signIn(context, testInfo.project.use.baseURL);
  ({ lastYear } = await seedLookBack(supabase));
  await context.close();
});

test.afterAll(async ({ browser }, testInfo) => {
  const context = await browser.newContext();
  const { supabase } = await signIn(context, testInfo.project.use.baseURL);
  await clearLookBack(supabase);
  await context.close();
});

test.beforeEach(async ({ context, baseURL }) => {
  await signIn(context, baseURL);
});

// tema lewat cookie fl_theme, sama seperti setelah dipilih di pengaturan (MOOD-4)
async function open(page: Page, path: string, theme: Theme = "light") {
  const url = test.info().project.use.baseURL ?? "";
  await page.context().addCookies([{ name: "fl_theme", value: theme, url }]);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

const archiveCards = (page: Page) => page.locator('main section a[href^="/entri/"]');

for (const theme of THEMES) {
  test(`kalender bulan berentri (tema ${theme === "light" ? "terang" : "malam"})`, async ({
    page,
  }) => {
    await open(page, `/kalender?bulan=${LOOK_BACK_MONTH}`, theme);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("kalender november 2026");

    const grid = page.getByRole("region", { name: "kalender mood" });
    await expect(grid.getByRole("link", { name: "1 november, senang" })).toBeVisible();
    await expect(grid.getByRole("link", { name: "13 november, berat" })).toHaveCSS(
      "background-color",
      "rgb(86, 113, 156)",
    );
    // hari tanpa entri bukan tautan
    await expect(grid.getByRole("link", { name: /^7 november/ })).toHaveCount(0);
    await expect(grid.getByRole("link")).toHaveCount(20);

    const recap = page.getByRole("link", { name: /rekap mood bulan ini/ });
    await expect(recap).toContainText("12 positif");
    await expect(recap).toContainText("4 netral");
    await expect(recap).toContainText("5 berat");
    await expect(page.getByRole("link", { name: "bulan berikutnya" })).toBeVisible();

    // dua entri di 12 nov: sel memakai mood entri terakhir dan membukanya
    await grid.getByRole("link", { name: "12 november, senang" }).click();
    await page.waitForURL(/\/entri\/[0-9a-f-]+$/);
    await expect(page.getByRole("heading", { name: "malam yang hangat" })).toBeVisible();
  });
}

test("kalender bulan kosong dan bulan berjalan", async ({ page }) => {
  await open(page, "/kalender?bulan=2025-01");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("kalender januari 2025");
  await expect(page.getByRole("region", { name: "kalender mood" }).getByRole("link")).toHaveCount(
    0,
  );
  await expect(page.getByText("belum ada entri bulan ini.", { exact: false })).toBeVisible();

  await open(page, "/kalender");
  const today = Number(
    new Intl.DateTimeFormat("en", { day: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()),
  );
  await expect(page.locator('[aria-current="date"]')).toHaveText(String(today));
  await expect(page.getByRole("button", { name: "bulan berikutnya" })).toBeDisabled();
  await expect(page.getByRole("link", { name: /hari ini, setahun lalu/ })).toContainText(
    "2 kenangan di tanggal",
  );
});

test("rekap bulanan cocok dengan data uji", async ({ page }) => {
  await open(page, `/kalender?bulan=${LOOK_BACK_MONTH}`);
  await page.getByRole("link", { name: /rekap mood bulan ini/ }).click();
  await page.waitForURL(`**/rekap?bulan=${LOOK_BACK_MONTH}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^rekap november/);

  const stat = (label: string) => page.locator(`div:has(> span:text-is("${label}"))`);
  await expect(stat("entri")).toContainText("21");
  await expect(stat("hari beruntun")).toContainText("7");
  await expect(stat("mood terbanyak")).toContainText("senang");

  const moods = page.getByRole("region", { name: "mood bulan ini" }).getByRole("listitem");
  await expect(moods).toHaveCount(9);
  await expect(moods.filter({ hasText: "bahagia" })).toContainText("3");
  await expect(moods.filter({ hasText: "berat" })).toContainText("1");

  await expect(
    page.getByRole("region", { name: "tag paling sering" }).getByRole("listitem"),
  ).toHaveText(["#lb-belajar · 5", "#lb-syukur · 4", "#lb-keluarga · 3"]);

  await page.getByRole("link", { name: "kembali ke kalender" }).click();
  await page.waitForURL(`**/kalender?bulan=${LOOK_BACK_MONTH}`);
});

for (const theme of THEMES) {
  test(`hari ini, setahun lalu (tema ${theme === "light" ? "terang" : "malam"})`, async ({
    page,
  }) => {
    await open(page, "/kalender", theme);
    await page.getByRole("link", { name: /hari ini, setahun lalu/ }).click();
    await page.waitForURL("**/setahun-lalu");
    await open(page, "/setahun-lalu", theme);

    const cards = page.locator('a[href^="/entri/"]');
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText("kenangan tahun lalu");
    await expect(cards.first()).toContainText(lastYear.slice(0, 4));
    await expect(cards.first()).toContainText("bersyukur");
    await expect(cards.nth(1)).toContainText("kenangan dua tahun lalu");
    // kartu memakai tema mood: terang = latar pastel, malam = garis aksen mood
    const [property, value] =
      theme === "light"
        ? ["background-color", "rgb(251, 240, 204)"]
        : ["border-top-color", "rgb(244, 215, 122)"];
    await expect(cards.first()).toHaveCSS(property, value);
  });
}

// 5.5: halaman berdata dipindai axe di kedua tema
for (const theme of THEMES) {
  test(`aksesibilitas kalender, rekap, setahun lalu, arsip (tema ${theme === "light" ? "terang" : "malam"})`, async ({
    page,
  }) => {
    for (const path of [
      `/kalender?bulan=${LOOK_BACK_MONTH}`,
      `/rekap?bulan=${LOOK_BACK_MONTH}`,
      "/setahun-lalu",
      "/arsip",
    ]) {
      await open(page, path, theme);
      await expectNoA11yViolations(page, `${path} (${theme})`);
    }
  });
}

test("arsip: cari kata tanpa memasukkannya ke URL", async ({ page }) => {
  await open(page, "/arsip");
  const search = page.getByRole("searchbox", { name: "cari entri" });
  await search.fill("pelangi");
  await search.press("Enter");
  await expect(archiveCards(page)).toHaveCount(1);
  await expect(archiveCards(page)).toContainText("macet dan hujan");
  await expect(page.getByRole("heading", { name: /november 2026 · 1 entri/ })).toBeVisible();
  expect(page.url()).not.toContain("pelangi");

  await search.fill("tidakadakatainidimanapun");
  await search.press("Enter");
  await expect(page.getByText("tidak ada entri yang cocok", { exact: false })).toBeVisible();

  // mengosongkan kolom kembali ke daftar awal
  await search.fill("");
  await expect(archiveCards(page)).toHaveCount(20);
});

test("arsip: filter mood dan tag lewat query string", async ({ page }) => {
  await open(page, "/arsip");
  const filters = page.getByRole("navigation", { name: "filter arsip" });

  await filters.getByRole("link", { name: "#lb-belajar" }).click();
  await expect(page).toHaveURL(/\/arsip\?tag=[0-9a-f-]+$/);
  await expect(archiveCards(page)).toHaveCount(5);

  await filters.getByRole("link", { name: "senang" }).click();
  await expect(page).toHaveURL(/mood=senang&tag=/);
  await expect(archiveCards(page)).toHaveCount(2);
  await expect(archiveCards(page).first()).toContainText("nilai keluar");

  // pencarian yang aktif ikut menyaring ulang saat filter berganti
  await filters.getByRole("link", { name: "semua" }).click();
  await expect(page).toHaveURL(/\/arsip$/);
  const search = page.getByRole("searchbox", { name: "cari entri" });
  await search.fill("kemarin");
  await search.press("Enter");
  await expect(archiveCards(page)).toHaveCount(2);
  await filters.getByRole("link", { name: "sedih" }).click();
  await expect(page).toHaveURL(/mood=sedih/);
  await expect(archiveCards(page)).toHaveCount(1);
  await expect(archiveCards(page)).toContainText("pagi mendung");
  await expect(search).toHaveValue("kemarin");
});

test("arsip: muat lebih banyak", async ({ page }) => {
  await open(page, "/arsip?mood=senang");
  // 7 entri senang di data uji: muat semua tanpa tombol. Dihitung di grup november saja:
  // entry.spec.ts (paralel) bisa sedang punya entri senang bertanggal hari ini
  const november = page.getByRole("region", { name: "november 2026" });
  await expect(november.locator('a[href^="/entri/"]')).toHaveCount(7);
  await expect(page.getByRole("button", { name: "muat lebih banyak" })).toHaveCount(0);

  await open(page, "/arsip");
  await expect(archiveCards(page)).toHaveCount(20);
  await expect(page.getByText("minggu santai")).toHaveCount(0);
  await page.getByRole("button", { name: "muat lebih banyak" }).click();
  await expect(page.getByText("minggu santai")).toBeVisible();
  await expect(page.getByText("kenangan dua tahun lalu")).toBeVisible();
  await expect(page.getByRole("heading", { name: /november 2026 · 21 entri/ })).toBeVisible();
});
