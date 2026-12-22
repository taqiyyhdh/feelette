import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { THEME_COLOR } from "@/lib/theme";

const tokens = readFileSync("src/styles/tokens.css", "utf8");

// nilai --page pertama di blok tema yang diawali selector ini
function pageToken(selector: string): string | undefined {
  const block = tokens.slice(tokens.indexOf(selector));
  return block.match(/--page:\s*(#[0-9a-f]{6});/i)?.[1].toLowerCase();
}

describe("THEME_COLOR", () => {
  it("sama dengan --page di tokens.css untuk kedua tema", () => {
    expect(THEME_COLOR.light).toBe(pageToken('[data-theme="light"] {'));
    expect(THEME_COLOR.dark).toBe(pageToken('[data-theme="dark"] {'));
  });
});
