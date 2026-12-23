import { type BrowserContext, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { signIn } from "./helpers/auth";

// 5.5: pindai axe di halaman yang tidak butuh data entri, tema terang dan malam.
// Halaman berdata (kalender, rekap, setahun lalu, arsip, baca/tulis entri) dipindai di
// look-back.spec.ts dan entry.spec.ts, yang sudah membuat datanya sendiri.
const THEMES = [
  { theme: "light", name: "terang" },
  { theme: "dark", name: "malam" },
] as const;

const setTheme = (context: BrowserContext, baseURL: string | undefined, theme: string) =>
  context.addCookies([{ name: "fl_theme", value: theme, url: baseURL ?? "" }]);

for (const { theme, name } of THEMES) {
  test.describe(`tema ${name}`, () => {
    test("masuk", async ({ page, context, baseURL }) => {
      await setTheme(context, baseURL, theme);
      await page.goto("/masuk");
      await expectNoA11yViolations(page, `/masuk (${name})`);
    });

    test("kunci PIN", async ({ page, context, baseURL }) => {
      await signIn(context, baseURL, { unlocked: false });
      await setTheme(context, baseURL, theme);
      // /kunci, atau /pin/buat bila pin.spec.ts (paralel) sedang mereset PIN akun e2e
      await page.goto("/kunci", { waitUntil: "networkidle" });
      await expectNoA11yViolations(page, `${new URL(page.url()).pathname} (${name})`);
    });

    test("halaman privat tanpa data entri", async ({ page, context, baseURL }) => {
      await signIn(context, baseURL);
      await setTheme(context, baseURL, theme);
      for (const path of ["/", "/pengaturan", "/pengaturan/ganti-pin", "/halaman-tidak-ada"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        await expectNoA11yViolations(page, `${path} (${name})`);
      }
    });

    test("panel mood dan panel pengaturan", async ({ page, context, baseURL }) => {
      await signIn(context, baseURL);
      await setTheme(context, baseURL, theme);
      await page.goto("/pengaturan", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: /ukuran huruf/ }).click();
      await expectNoA11yViolations(page, `panel ukuran huruf (${name})`);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: /pengingat menulis/ }).click();
      await expectNoA11yViolations(page, `panel pengingat (${name})`);
    });
  });
}
