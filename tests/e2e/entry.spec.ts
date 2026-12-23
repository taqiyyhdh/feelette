import { expect, test, type BrowserContext } from "@playwright/test";
import { MOODS } from "@/features/mood/constants";
import { todayWIB } from "@/lib/date";
import { expectNoA11yViolations } from "./helpers/a11y";
import { signIn } from "./helpers/auth";

// semua test di file ini memakai akun e2e yang sama dan membersihkan entrinya sendiri,
// jadi dijalankan berurutan supaya tidak saling menghapus data
test.describe.configure({ mode: "serial" });

type Theme = "light" | "dark";

// tema lewat cookie fl_theme, sama seperti setelah dipilih di pengaturan (MOOD-4)
async function setTheme(context: BrowserContext, baseURL: string | undefined, theme: Theme) {
  await context.addCookies([{ name: "fl_theme", value: theme, url: baseURL ?? "" }]);
}

async function cleanUp(context: BrowserContext, baseURL: string | undefined) {
  const { supabase } = await signIn(context, baseURL);
  // akun e2e fiktif: entry_tags ikut terhapus lewat cascade. Hanya entri mulai hari ini;
  // entri sebelum hari ini milik look-back.spec.ts yang berjalan paralel
  await supabase.from("entries").delete().gte("date_key", todayWIB());
  await supabase.from("tags").delete().like("name", "e2e-%");
  return supabase;
}

// warna yang membuktikan tema mood terpasang (SYSTEM_DESIGN §6.2)
const THEMES: { theme: Theme; mood: string; check: [string, string, string] }[] = [
  // terang: latar halaman = --m-bg cemas
  {
    theme: "light",
    mood: "cemas",
    check: ["div[data-mood].bg-mood-paper", "background-color", "rgb(236, 230, 245)"],
  },
  // malam: latar tetap --page, garis kartu = --m-accent malam sedih
  { theme: "dark", mood: "sedih", check: ["article", "border-top-color", "rgb(169, 198, 232)"] },
];

for (const { theme, mood, check } of THEMES) {
  test(`tulis, baca, lalu hapus entri (tema ${theme === "light" ? "terang" : "malam"})`, async ({
    page,
    context,
    baseURL,
  }) => {
    test.setTimeout(90_000);
    const supabase = await cleanUp(context, baseURL);

    await setTheme(context, baseURL, theme);

    // pilih mood → panel → buat tag baru → pakai
    await page.goto("/");
    await page.getByRole("button", { name: new RegExp(`^${mood}`) }).click();
    const sheet = page.getByRole("dialog", { name: "pilih mood" });
    await expect(sheet.getByRole("radio", { name: mood })).toHaveAttribute("aria-checked", "true");
    await sheet.getByRole("button", { name: "+ tag baru" }).click();
    await sheet.getByRole("textbox", { name: "nama tag baru" }).fill(`e2e-${theme}`);
    await sheet.getByRole("button", { name: "tambah" }).click();
    await expect(sheet.getByRole("button", { name: `#e2e-${theme}` })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expectNoA11yViolations(page, `panel mood (${theme})`);
    await sheet.getByRole("button", { name: "pakai" }).click();
    await page.waitForURL(/\/entri\/[0-9a-f-]+\/edit$/);
    const id = page.url().split("/").at(-2) ?? "";

    // tulis: judul, tebal, Aa, daftar
    await page.getByRole("textbox", { name: "judul entri" }).fill("sore yang tenang");
    const body = page.getByRole("textbox", { name: "isi entri" });
    await body.click();
    await page.keyboard.type("hari ini ");
    await page.getByRole("button", { name: "tebal" }).click();
    await page.keyboard.type("hafal kosakata baru");
    await page.getByRole("button", { name: "tebal" }).click();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "tulisan tangan" }).click();
    await page.keyboard.type("hal yang aku syukuri:");
    await page.getByRole("button", { name: "tulisan tangan" }).click();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "daftar" }).click();
    await page.keyboard.type("teh hangat");
    await expect(page.getByText("11 kata")).toBeVisible();

    // simpan otomatis sampai ke database
    await expect
      .poll(
        async () =>
          (await supabase.from("entries").select("content_text").eq("id", id).single()).data
            ?.content_text,
        { timeout: 10_000 },
      )
      .toBe("hari ini hafal kosakata baru\nhal yang aku syukuri:\nteh hangat");
    await expect(page.getByRole("status")).toContainText(/tersimpan · \d\d\.\d\d/);
    await expectNoA11yViolations(page, `editor (${theme})`);

    // selesai → halaman baca bertema mood
    await page.getByRole("button", { name: "selesai" }).click();
    await page.waitForURL(`**/entri/${id}`);
    await expect(page.getByRole("heading", { name: "sore yang tenang" })).toBeVisible();
    await expect(page.getByText(`tema ikut mood: ${mood}`)).toBeVisible();
    const article = page.locator("article");
    await expect(article.locator("strong")).toHaveText("hafal kosakata baru");
    await expect(article.locator("[data-handwriting]")).toHaveText("hal yang aku syukuri:");
    await expect(article.getByRole("listitem").filter({ hasText: "teh hangat" })).toBeVisible();
    await expect(page.getByRole("list", { name: "tag entri" })).toHaveText(`#e2e-${theme}`);
    await expect(
      page.getByText("hari berat juga bagian dari cerita.", { exact: false }),
    ).toBeVisible();
    await expect(page.locator(check[0])).toHaveCSS(check[1], check[2]);
    await expectNoA11yViolations(page, `baca entri ${mood} (${theme})`);

    // hapus → /arsip → entri tidak bisa dibuka lagi
    await page.getByRole("button", { name: "hapus entri" }).click();
    const dialog = page.getByRole("alertdialog", { name: "hapus entri ini?" });
    await expect(dialog).toContainText("“sore yang tenang”");
    await expectNoA11yViolations(page, `dialog hapus (${theme})`);
    await dialog.getByRole("button", { name: "hapus" }).click();
    await page.waitForURL("**/arsip");
    expect((await page.goto(`/entri/${id}`))?.status()).toBe(404);
    // tanpa loading.tsx di /entri/[id]: status 404 harus terkirim sebelum isi halaman (5.6)
    expect((await page.goto(`/entri/${id}/edit`))?.status()).toBe(404);
  });
}

test("tulisan saat offline terkirim setelah online lagi (ENT-7)", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const supabase = await cleanUp(context, baseURL);
  const { data } = await supabase
    .from("entries")
    .insert({ mood: "lelah", date_key: todayWIB(), entry_at: new Date().toISOString() })
    .select("id")
    .single();
  const id = data?.id ?? "";

  await page.goto(`/entri/${id}/edit`);
  const status = page.getByRole("status");
  await page.getByRole("textbox", { name: "isi entri" }).click();

  await context.setOffline(true);
  await page.keyboard.type("ditulis tanpa sinyal");
  await expect(status).toContainText("belum tersimpan · coba lagi", { timeout: 10_000 });
  // draf aman di perangkat selama offline
  const draft = await page.evaluate((key) => localStorage.getItem(key), `fl-draft-${id}`);
  expect(draft).toContain("ditulis tanpa sinyal");

  await context.setOffline(false);
  await expect
    .poll(
      async () =>
        (await supabase.from("entries").select("content_text").eq("id", id).single()).data
          ?.content_text,
      { timeout: 10_000 },
    )
    .toBe("ditulis tanpa sinyal");
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), `fl-draft-${id}`))
    .toBeNull();

  await supabase.from("entries").delete().eq("id", id);
});

// 5.5: setiap mood punya warna sendiri di layar baca, jadi kesembilannya dipindai di kedua tema
test("aksesibilitas layar baca untuk 9 mood dan beranda berentri", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(180_000);
  const supabase = await cleanUp(context, baseURL);
  const { data, error } = await supabase
    .from("entries")
    .insert(
      MOODS.map((mood) => ({
        mood,
        title: `entri ${mood}`,
        content: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "hari yang " },
                { type: "text", text: "cukup", marks: [{ type: "bold" }] },
                { type: "text", text: " baik." },
              ],
            },
          ],
        },
        content_text: "hari yang cukup baik.",
        word_count: 4,
        date_key: todayWIB(),
        entry_at: new Date().toISOString(),
      })),
    )
    .select("id, mood");
  expect(error).toBeNull();

  try {
    for (const theme of ["light", "dark"] as const) {
      await setTheme(context, baseURL, theme);
      await page.goto("/", { waitUntil: "networkidle" });
      await expectNoA11yViolations(page, `beranda berentri (${theme})`);
      for (const { id, mood } of data ?? []) {
        await page.goto(`/entri/${id}`, { waitUntil: "networkidle" });
        await expectNoA11yViolations(page, `baca entri ${mood} (${theme})`);
      }
    }
  } finally {
    await cleanUp(context, baseURL);
  }
});
