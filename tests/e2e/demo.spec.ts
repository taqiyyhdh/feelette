import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { parsePublicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";
import { signIn } from "./helpers/auth";
import { typePin } from "./helpers/pin";

// Mode demo (fase 7). Server E2E dinyalakan dengan DEMO_ENABLED=true (playwright.config.ts).
// Setiap test membuat tamu anonim baru di feelette-dev; tamu dihapus pg_cron setelah 3 hari.
const DEMO_PIN = "2468";

const banner = (page: Page) =>
  page.getByRole("note").filter({ hasText: "mode demo · data akan dihapus otomatis" });

// masuk sebagai tamu sampai layar kunci (data contoh dan PIN demo sudah dibuat server)
async function startDemo(page: Page) {
  await page.goto("/masuk");
  const button = page.getByRole("button", { name: "coba demo" });
  await expect(
    button,
    "tombol coba demo tidak ada: jalankan server E2E dengan DEMO_ENABLED=true",
  ).toBeVisible();
  await button.click();
  await page.waitForURL("**/kunci", { timeout: 30_000 });
}

test("coba demo: masuk, buka dengan PIN demo, data contoh langsung ada, ekspor tidak ada (DEMO-1–4)", async ({
  page,
}) => {
  await startDemo(page);

  // DEMO-3: PIN demo terlihat, "lupa PIN?" tidak ada (tamu tidak punya akun Google)
  await expect(page.getByText(`masukkan PIN demo ${DEMO_PIN} untuk membuka diary`)).toBeVisible();
  await expect(page.getByRole("button", { name: "lupa PIN?" })).toHaveCount(0);
  await expect(banner(page)).toBeVisible();

  await typePin(page, DEMO_PIN);
  await page.waitForURL((url) => url.pathname === "/");
  await expect(banner(page)).toBeVisible();
  // DEMO-2: entri contoh hari ini langsung ada di beranda
  await expect(page.getByText("kopi susu di teras")).toBeVisible();

  // kalender bulan ini tidak kosong; tanggal 1 pun selalu punya entri hari ini
  await page.goto("/kalender");
  await expect(banner(page)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "kalender mood" }).getByRole("link").first(),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /hari ini, setahun lalu/ })).toContainText(
    "1 kenangan",
  );

  // ±20 entri contoh: halaman pertama arsip penuh (20 per halaman)
  await page.goto("/arsip");
  await expect(page.locator('main section a[href^="/entri/"]')).toHaveCount(20);

  // DEMO-3: ekspor tidak tersedia untuk tamu, di UI maupun di API
  await page.goto("/pengaturan");
  await expect(banner(page)).toBeVisible();
  await expect(page.getByText("akun demo")).toBeVisible();
  await expect(page.getByRole("link", { name: /ekspor diary/ })).toHaveCount(0);
  const exported = await page.request.get("/api/export");
  expect(exported.status()).toBe(403);
});

// klien Supabase dengan sesi tamu dari cookie browser, seperti yang dipakai aplikasi
async function guestClient(context: BrowserContext) {
  const env = parsePublicEnv(process.env);
  const cookies = (await context.cookies()).map(({ name, value }) => ({ name, value }));
  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { cookies: { getAll: () => cookies, setAll: () => {} } },
  );
}

test("tamu hanya melihat datanya sendiri lewat API Supabase (DEMO-6)", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  // id pemilik dari akun e2e di context terpisah; data pemilik hanya dibaca, tidak diubah
  const ownerContext = await browser.newContext();
  const { userId: ownerId } = await signIn(ownerContext, baseURL, { unlocked: false });
  await ownerContext.close();

  await startDemo(page);
  const supabase = await guestClient(context);
  const { data: claims } = await supabase.auth.getClaims();
  const guestId = claims?.claims.sub;
  expect(claims?.claims.is_anonymous).toBe(true);
  expect(guestId).not.toBe(ownerId);

  const owned = await supabase.from("entries").select("id").eq("user_id", ownerId);
  expect(owned.error).toBeNull();
  expect(owned.data).toHaveLength(0);

  const visible = await supabase.from("entries").select("user_id");
  expect(visible.error).toBeNull();
  expect(visible.data?.length).toBeGreaterThanOrEqual(20);
  expect(new Set(visible.data?.map((row) => row.user_id))).toEqual(new Set([guestId]));

  const tags = await supabase.from("tags").select("user_id").eq("user_id", ownerId);
  expect(tags.data).toHaveLength(0);
  const profile = await supabase.from("profiles").select("user_id").eq("user_id", ownerId);
  expect(profile.data).toHaveLength(0);
});
