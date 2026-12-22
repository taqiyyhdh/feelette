import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";

test("halaman masuk menampilkan tombol google", async ({ page }) => {
  await page.goto("/masuk");

  await expect(page).toHaveTitle("masuk · feelette");
  await expect(page.getByRole("heading", { level: 1, name: "feelette" })).toBeVisible();
  await expect(page.getByRole("button", { name: "masuk dengan Google" })).toBeEnabled();
  await expect(page.getByText("hanya akun yang sudah diizinkan yang bisa masuk.")).toBeVisible();
});

const DENIED = "akun ini tidak punya akses ke feelette.";

test("akun yang ditolak melihat pesan galat akses", async ({ page }) => {
  await page.goto("/masuk?galat=akses");
  await expect(page.getByText(DENIED)).toBeVisible();
});

test("pesan galat akses hanya untuk kode galat yang dikenal", async ({ page }) => {
  await page.goto("/masuk");
  await expect(page.getByText(DENIED)).toHaveCount(0);

  await page.goto("/masuk?galat=lain");
  await expect(page.getByText(DENIED)).toHaveCount(0);
});

test("tombol google mengarah ke oauth supabase dengan pkce", async ({ page }) => {
  // navigasi ke Supabase dicegat supaya test tidak bergantung pada Google atau jaringan
  await page.route("**/auth/v1/authorize**", (route) =>
    route.fulfill({ status: 200, contentType: "text/plain", body: "oauth dicegat" }),
  );
  await page.goto("/masuk");

  const [request] = await Promise.all([
    page.waitForRequest("**/auth/v1/authorize**"),
    page.getByRole("button", { name: "masuk dengan Google" }).click(),
  ]);

  const url = new URL(request.url());
  expect(url.searchParams.get("provider")).toBe("google");
  expect(new URL(url.searchParams.get("redirect_to") ?? "").pathname).toBe("/auth/callback");
  expect(url.searchParams.get("code_challenge")).toBeTruthy();
});

test("callback tanpa code kembali ke halaman masuk", async ({ page }) => {
  // mis. pengguna menekan batal di layar Google
  await page.goto("/auth/callback?error=access_denied");
  await expect(page).toHaveURL("/masuk");
});

test("callback dengan code tidak sah kembali ke halaman masuk", async ({ page }) => {
  // tanpa cookie verifier PKCE, pertukaran gagal sebelum ada request ke Supabase
  await page.goto("/auth/callback?code=palsu");
  await expect(page).toHaveURL("/masuk");
});

test("helper login memasang sesi e2e", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL);
  await page.goto("/");

  // sesi masih ada setelah proxy memperbaruinya; cookie bisa terpotong jadi .0, .1, ...
  const cookies = await context.cookies();
  expect(cookies.some(({ name }) => /^sb-.+-auth-token(\.\d+)?$/.test(name))).toBe(true);
});
