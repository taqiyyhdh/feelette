import { expect, type Page, test } from "@playwright/test";
import { E2E_EMAIL, signIn } from "./helpers/auth";

type Supabase = Awaited<ReturnType<typeof signIn>>["supabase"];

// Semua test mengubah profil akun e2e yang sama, jadi berurutan dan selalu dikembalikan.
// "tema ikut mood" tidak diubah: entry.spec.ts (berjalan paralel) bergantung pada nilai true.
// Kunci otomatis diuji di pin.spec.ts karena memengaruhi lama berlaku cookie PIN.
test.describe.configure({ mode: "serial" });

let supabase: Supabase;
let userId: string;

async function resetProfile() {
  const { error } = await supabase
    .from("profiles")
    .update({
      prompt_enabled: true,
      font_size: "medium",
      theme_mode: "system",
      reminder_time: null,
    })
    .eq("user_id", userId);
  expect(error).toBeNull();
}

async function savedProfile() {
  const { data } = await supabase
    .from("profiles")
    .select("prompt_enabled, font_size, theme_mode, reminder_time")
    .single();
  return data;
}

// tunggu hidrasi supaya klik pertama tidak hilang
const openSettings = (page: Page) => page.goto("/pengaturan", { waitUntil: "networkidle" });

test.beforeEach(async ({ context, baseURL }) => {
  ({ supabase, userId } = await signIn(context, baseURL));
  await resetProfile();
});

test.afterEach(async () => {
  await resetProfile();
});

test("pengaturan menampilkan kartu tampilan, keamanan, menulis, dan akun (SET-5)", async ({
  page,
}) => {
  await openSettings(page);

  for (const name of ["tampilan", "keamanan", "menulis", "akun"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.getByText(E2E_EMAIL)).toBeVisible();
  await expect(page.getByRole("switch", { name: /sidik jari/ })).toBeDisabled();
  // PIN selalu wajib (AUTH-4), jadi tidak ada toggle untuk mematikannya
  await expect(page.getByText("kunci dengan PIN")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "ganti PIN" })).toHaveAttribute(
    "href",
    "/pengaturan/ganti-pin",
  );
});

test("prompt harian dimatikan tetap mati setelah muat ulang (SET-3)", async ({ page }) => {
  await openSettings(page);
  const toggle = page.getByRole("switch", { name: /prompt harian/ });
  await expect(toggle).toBeChecked();

  await page.getByText("prompt harian", { exact: true }).click();
  await expect(toggle).not.toBeChecked();
  await expect.poll(async () => (await savedProfile())?.prompt_enabled).toBe(false);

  await page.reload();
  await expect(page.getByRole("switch", { name: /prompt harian/ })).not.toBeChecked();
});

test("ukuran huruf dipilih lewat panel dan bertahan (SET-1)", async ({ page }) => {
  await openSettings(page);
  const row = page.getByRole("button", { name: /ukuran huruf/ });
  await expect(row).toContainText("sedang");

  await row.click();
  const sheet = page.getByRole("dialog", { name: "ukuran huruf" });
  await expect(sheet.getByRole("radio", { name: "sedang" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await sheet.getByRole("radio", { name: "besar" }).click();
  await expect(sheet).toBeHidden();
  await expect(row).toContainText("besar");
  await expect.poll(async () => (await savedProfile())?.font_size).toBe("large");

  await page.reload();
  await expect(page.getByRole("button", { name: /ukuran huruf/ })).toContainText("besar");
  // isi entri (ENTRY_PROSE) memakai --entry-text dari pembungkus halaman privat
  const app = page.locator("[data-font-size]");
  await expect(app).toHaveAttribute("data-font-size", "large");
  expect(
    await app.evaluate((el) => getComputedStyle(el).getPropertyValue("--entry-text").trim()),
  ).toBe("1.125rem");
});

test("tema malam tersimpan di profil dan cookie fl_theme (SET-1, MOOD-4)", async ({
  page,
  context,
}) => {
  await openSettings(page);
  const row = page.getByRole("button", { name: /^tema terang/ });
  await expect(row).toContainText("ikuti sistem");

  await row.click();
  await page.getByRole("dialog", { name: "tema" }).getByRole("radio", { name: "malam" }).click();
  await expect.poll(async () => (await savedProfile())?.theme_mode).toBe("dark");
  await expect
    .poll(async () => (await context.cookies()).find((c) => c.name === "fl_theme")?.value)
    .toBe("dark");

  // tema langsung berganti tanpa muat ulang, lalu tetap malam setelah muat ulang
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.getByRole("button", { name: /^tema terang/ })).toContainText("malam");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  // kembali ke "ikuti sistem": perangkat uji memakai tema terang
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^tema terang/ }).click();
  await page
    .getByRole("dialog", { name: "tema" })
    .getByRole("radio", { name: "ikuti sistem" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("pengingat menulis disimpan lalu dimatikan (SET-3)", async ({ page }) => {
  await openSettings(page);
  const row = page.getByRole("button", { name: /pengingat menulis/ });
  await expect(row).toContainText("mati");

  await row.click();
  const sheet = page.getByRole("dialog", { name: "pengingat menulis" });
  await sheet.getByLabel("jam").fill("20:30");
  await sheet.getByRole("button", { name: "simpan" }).click();
  await expect(row).toContainText("20.30");
  await expect.poll(async () => (await savedProfile())?.reminder_time).toBe("20:30:00");

  await page.reload();
  await expect(row).toContainText("20.30");

  await page.waitForLoadState("networkidle");
  await row.click();
  await sheet.getByRole("button", { name: "matikan pengingat" }).click();
  await expect(row).toContainText("mati");
  await expect.poll(async () => (await savedProfile())?.reminder_time).toBeNull();
});
