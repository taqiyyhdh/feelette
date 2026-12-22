import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";

test("halaman awal terbuka", async ({ page, context, baseURL }) => {
  // beranda wajib sesi; tanpa login proxy mengarahkan ke /masuk
  await signIn(context, baseURL);
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL("/");
  await expect(page.locator("main")).toBeVisible();
});
