import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { todayWIB } from "@/lib/date";
import { signIn } from "./helpers/auth";

test("ekspor diary mengunduh JSON berisi semua entri dan tag (SET-4)", async ({
  page,
  context,
  baseURL,
}) => {
  const { supabase } = await signIn(context, baseURL);
  const snapshot = async () => ({
    entries: new Set(((await supabase.from("entries").select("id")).data ?? []).map((r) => r.id)),
    tags: new Set(((await supabase.from("tags").select("name")).data ?? []).map((r) => r.name)),
  });

  await page.goto("/pengaturan");
  const before = await snapshot();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /ekspor diary/ }).click();
  const file = await download;
  const after = await snapshot();

  expect(file.suggestedFilename()).toBe(`feelette-${todayWIB()}.json`);
  const data = JSON.parse(await readFile((await file.path()) ?? "", "utf8"));
  expect(data).toMatchObject({ app: "feelette", version: 1 });

  // test lain (akun yang sama) bisa menambah/menghapus entri selama unduhan: yang ada sebelum
  // dan sesudah unduhan pasti ikut terekspor
  const exported = new Set(data.entries.map((entry: { id: string }) => entry.id));
  for (const id of before.entries) if (after.entries.has(id)) expect(exported).toContain(id);
  const exportedTags = new Set(data.tags.map((tag: { name: string }) => tag.name));
  for (const name of before.tags) if (after.tags.has(name)) expect(exportedTags).toContain(name);

  for (const entry of data.entries) {
    expect(entry).not.toHaveProperty("user_id");
    expect(Array.isArray(entry.tags)).toBe(true);
  }
});

test("ekspor tanpa buka kunci PIN tidak mengirim data", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL, { unlocked: false });
  const response = await page.request.get("/api/export", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toContain("/kunci");
});
