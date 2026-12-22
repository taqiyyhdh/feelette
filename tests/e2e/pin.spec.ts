import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { signIn, unlock } from "./helpers/auth";
import { E2E_PIN, typePin } from "./helpers/pin";

// Semua test di sini mengubah PIN akun e2e yang sama, jadi dijalankan berurutan.
// Test di file lain tidak bergantung pada status PIN akun ini.
test.describe.configure({ mode: "serial" });

test("buat PIN: masukkan, ulangi, lalu tersimpan (AUTH-3)", async ({ page, context, baseURL }) => {
  const { supabase } = await signIn(context, baseURL);
  await supabase.rpc("reset_pin");

  await page.goto("/pin/buat");
  await expect(page.getByRole("heading", { level: 1, name: "buat PIN" })).toBeVisible();
  const dots = page.getByRole("img", { name: /dari 4 angka terisi/ });
  const steps = page.getByRole("list", { name: "langkah" });
  await expect(steps.locator('[aria-current="step"]')).toHaveText("1. masukkan");

  // PIN lemah ditolak di langkah pertama
  await typePin(page, "1111");
  await expect(page.getByText("PIN ini terlalu mudah ditebak. coba yang lain, ya.")).toBeVisible();
  await expect(dots).toHaveAccessibleName("0 dari 4 angka terisi");

  // ulangan berbeda kembali ke langkah pertama
  await typePin(page, E2E_PIN);
  await expect(steps.locator('[aria-current="step"]')).toHaveText("2. ulangi");
  await typePin(page, "2581");
  await expect(page.getByText("PIN-nya belum sama. ulangi dari awal, ya.")).toBeVisible();
  await expect(steps.locator('[aria-current="step"]')).toHaveText("1. masukkan");

  await typePin(page, E2E_PIN);
  await typePin(page, E2E_PIN);
  await expect(page).toHaveURL("/");

  const { data: hasPin } = await supabase.rpc("has_pin");
  expect(hasPin).toBe(true);

  // PIN yang sudah ada tidak bisa dibuat ulang lewat halaman ini
  await page.goto("/pin/buat");
  await expect(page).toHaveURL("/");
});

test("tanpa buka kunci, halaman aplikasi diarahkan ke /kunci; PIN benar kembali ke halaman asal (AUTH-4)", async ({
  page,
  context,
  baseURL,
}) => {
  const { supabase } = await signIn(context, baseURL, { unlocked: false });
  await supabase.rpc("reset_pin");
  await supabase.rpc("set_pin", { pin: E2E_PIN });

  for (const path of ["/", "/arsip", "/pengaturan"]) {
    await page.goto(path);
    await expect(page).toHaveURL(`/kunci?next=${encodeURIComponent(path)}`);
  }

  await page.goto("/kalender");
  await expect(page).toHaveURL("/kunci?next=%2Fkalender");
  await expect(page.getByRole("heading", { level: 1, name: "feelette terkunci" })).toBeVisible();

  await typePin(page, "0852");
  await expect(page.getByText("PIN salah. coba lagi, ya.")).toBeVisible();
  await expect(page.getByRole("img", { name: /dari 4 angka terisi/ })).toHaveAccessibleName(
    "0 dari 4 angka terisi",
  );

  await typePin(page, E2E_PIN);
  await expect(page).toHaveURL("/kalender");
  const unlockCookie = (await context.cookies()).find(({ name }) => name === "fl_unlock");
  expect(unlockCookie?.httpOnly).toBe(true);
  expect(unlockCookie?.sameSite).toBe("Lax");
});

test("cookie buka kunci palsu ditolak dan next ke situs lain diabaikan", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, baseURL, { unlocked: false });
  await context.addCookies([{ name: "fl_unlock", value: "palsu.palsu", url: baseURL }]);
  await page.goto("/arsip");
  await expect(page).toHaveURL("/kunci?next=%2Farsip");

  await page.goto("/kunci?next=//contoh.invalid/curi");
  await typePin(page, E2E_PIN);
  await expect(page).toHaveURL("/");
});

test("akun tanpa PIN diarahkan dari /kunci ke /pin/buat", async ({ page, context, baseURL }) => {
  const { supabase } = await signIn(context, baseURL, { unlocked: false });
  await supabase.rpc("reset_pin");

  await page.goto("/");
  await expect(page).toHaveURL("/pin/buat");
});

test("salah 5 kali menampilkan hitung mundur 60 detik dan keypad nonaktif (AUTH-5)", async ({
  page,
  context,
  baseURL,
}) => {
  const { supabase } = await signIn(context, baseURL, { unlocked: false });
  await supabase.rpc("reset_pin");
  await supabase.rpc("set_pin", { pin: E2E_PIN });
  // jam palsu di browser: akhir hitung mundur dicek tanpa menunggu 60 detik sungguhan
  await page.clock.install();

  await page.goto("/kunci");
  for (let attempt = 1; attempt <= 4; attempt++) {
    await typePin(page, "0852");
    await expect(page.getByText("PIN salah. coba lagi, ya.")).toBeVisible();
  }
  await typePin(page, "0852");

  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("coba lagi dalam 60 detik.");
  await expect(page.getByText("terlalu sering salah.")).toBeVisible();
  const keypad = page.getByRole("group", { name: "papan angka PIN" });
  await expect(keypad.getByRole("button", { name: "5", exact: true })).toBeDisabled();
  await expect(keypad.getByRole("button", { name: "hapus angka" })).toBeDisabled();

  await page.clock.fastForward(30_000);
  await expect(timer).toHaveText("coba lagi dalam 30 detik.");

  await page.clock.fastForward(31_000);
  await expect(timer).toHaveCount(0);
  await expect(keypad.getByRole("button", { name: "5", exact: true })).toBeEnabled();

  // jeda di server tetap jalan dengan jam sungguhan; hapus PIN supaya test lain tidak ikut terjeda
  await supabase.rpc("reset_pin");
});

// timer kunci otomatis baru terpasang setelah hidrasi; jam palsu dimajukan sesudahnya
const gotoHydrated = (page: Page, path: string) => page.goto(path, { waitUntil: "networkidle" });

const hasUnlockCookie = async (context: BrowserContext) =>
  (await context.cookies()).some(({ name }) => name === "fl_unlock");

test("tidak aktif lebih dari 1 menit kembali ke /kunci (AUTH-4)", async ({
  page,
  context,
  baseURL,
}) => {
  const { supabase } = await signIn(context, baseURL);
  await supabase.rpc("reset_pin");
  await supabase.rpc("set_pin", { pin: E2E_PIN });
  await page.clock.install();

  await gotoHydrated(page, "/kalender");
  await page.clock.fastForward(61_000);

  await expect(page).toHaveURL("/kunci?next=%2Fkalender");
  expect(await hasUnlockCookie(context)).toBe(false);
  await page.goto("/");
  await expect(page).toHaveURL("/kunci?next=%2F");
});

test("kembali dari latar belakang setelah lebih dari 1 menit langsung terkunci", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, baseURL);
  await page.clock.install();
  await gotoHydrated(page, "/arsip");

  // pindah ke aplikasi lain; timer di tab latar belakang tidak berjalan
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const fakeNow = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(fakeNow + 61_000);
  await expect(page).toHaveURL("/arsip");

  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page).toHaveURL("/kunci?next=%2Farsip");
});

test("tetap aktif lebih dari 1 menit tidak terkunci", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL);
  await page.clock.install();
  await gotoHydrated(page, "/kalender");
  const heading = page.getByRole("heading", { level: 1, name: "kalender" });

  for (let i = 0; i < 4; i++) {
    await page.clock.fastForward(25_000);
    await heading.click();
  }

  await expect(page).toHaveURL("/kalender");
  expect(await hasUnlockCookie(context)).toBe(true);
});

test("cookie kedaluwarsa di server ditolak; navigasi memperpanjang cookie", async ({
  page,
  context,
  baseURL,
}) => {
  const { userId } = await signIn(context, baseURL, { unlocked: false });
  await unlock(context, baseURL!, userId, { now: Date.now() - 61_000 });
  await page.goto("/arsip");
  await expect(page).toHaveURL("/kunci?next=%2Farsip");

  // cookie dari helper tanpa masa berlaku; setelah lewat proxy, berlaku 60 detik lagi
  await unlock(context, baseURL!, userId);
  await page.goto("/arsip");
  await expect(page).toHaveURL("/arsip");
  const cookie = (await context.cookies()).find(({ name }) => name === "fl_unlock");
  expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 50);
});

test("Server Action saat cookie sudah kedaluwarsa di server berakhir di /kunci", async ({
  page,
  context,
  baseURL,
}) => {
  const { userId } = await signIn(context, baseURL);
  await page.clock.install();
  await gotoHydrated(page, "/kalender");

  // cookie habis di server (mis. ponsel tidur), tapi timer klien belum sempat mengunci
  await unlock(context, baseURL!, userId, { now: Date.now() - 61_000 });
  await page.clock.fastForward(31_000);
  // aktivitas memicu keepUnlocked; proxy mengalihkan action-nya ke /kunci
  await page.getByRole("heading", { level: 1, name: "kalender" }).click();

  await expect(page).toHaveURL("/kunci?next=%2Fkalender");
  expect(await hasUnlockCookie(context)).toBe(false);
});
