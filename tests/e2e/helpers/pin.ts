import type { Page } from "@playwright/test";

// PIN fiktif untuk akun e2e; bukan PIN siapa pun
export const E2E_PIN = "2580";
export const E2E_NEW_PIN = "4826";

// mengetik lewat tombol keypad di layar, seperti pengguna di HP
export async function typePin(page: Page, pin: string) {
  const keypad = page.getByRole("group", { name: "papan angka PIN" });
  for (const digit of pin) await keypad.getByRole("button", { name: digit, exact: true }).click();
}
