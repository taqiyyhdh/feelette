import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// aturan WCAG 2.2 A/AA (AGENTS: kontras ≥ 4.5:1, label tombol ikon, target sentuh)
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// ringkasan yang bisa dibaca di keluaran test: aturan, dampak, dan elemen (tanpa isi entri)
function summarize(violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"]) {
  return violations.map(({ id, impact, nodes }) => ({
    id,
    impact,
    targets: nodes.map((node) => node.target.join(" ")),
  }));
}

// 5.5: halaman (atau dialog yang sedang terbuka) tanpa pelanggaran axe
export async function expectNoA11yViolations(page: Page, label: string) {
  // animasi masuk (mis. panel bawah) membuat warna setengah transparan saat dipindai
  await page.waitForTimeout(300);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(summarize(violations), `pelanggaran aksesibilitas di ${label}`).toEqual([]);
}
