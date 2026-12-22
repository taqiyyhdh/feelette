import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { todayWIB } from "@/lib/date";
import { signIn } from "./helpers/auth";

// semua test di file ini memakai akun e2e yang sama dan membersihkan entrinya sendiri,
// jadi dijalankan berurutan supaya tidak saling menghapus data
test.describe.configure({ mode: "serial" });

type Theme = "light" | "dark";

// tema belum bisa dipilih lewat pengaturan (cookie fl_theme di langkah 5.2): pasang langsung,
// hanya setelah halaman terhidrasi (atribut <html> yang berubah sebelumnya memicu galat hidrasi)
async function setTheme(page: Page, theme: Theme) {
  await page.evaluate((value) => document.documentElement.setAttribute("data-theme", value), theme);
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

    // pilih mood → panel → buat tag baru → pakai
    await page.goto("/");
    await page.getByRole("button", { name: new RegExp(`^${mood}`) }).click();
    const sheet = page.getByRole("dialog", { name: "pilih mood" });
    // dipasang setelah panel terbuka: halaman sudah terhidrasi, jadi tidak ada galat hidrasi
    await setTheme(page, theme);
    await expect(sheet.getByRole("radio", { name: mood })).toHaveAttribute("aria-checked", "true");
    await sheet.getByRole("button", { name: "+ tag baru" }).click();
    await sheet.getByRole("textbox", { name: "nama tag baru" }).fill(`e2e-${theme}`);
    await sheet.getByRole("button", { name: "tambah" }).click();
    await expect(sheet.getByRole("button", { name: `#e2e-${theme}` })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await sheet.getByRole("button", { name: "pakai" }).click();
    await page.waitForURL(/\/entri\/[0-9a-f-]+\/edit$/);
    const id = page.url().split("/").at(-2) ?? "";
    await setTheme(page, theme);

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

    // selesai → halaman baca bertema mood
    await page.getByRole("button", { name: "selesai" }).click();
    await page.waitForURL(`**/entri/${id}`);
    await setTheme(page, theme);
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

    // hapus → /arsip → entri tidak bisa dibuka lagi
    await page.getByRole("button", { name: "hapus entri" }).click();
    const dialog = page.getByRole("alertdialog", { name: "hapus entri ini?" });
    await expect(dialog).toContainText("“sore yang tenang”");
    await dialog.getByRole("button", { name: "hapus" }).click();
    await page.waitForURL("**/arsip");
    expect((await page.goto(`/entri/${id}`))?.status()).toBe(404);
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
