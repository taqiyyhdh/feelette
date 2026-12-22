import { describe, expect, it } from "vitest";
import {
  createEntrySchema,
  MAX_TEXT,
  setEntryMoodSchema,
  toEntryInsert,
  toEntryPatch,
  updateEntrySchema,
} from "@/features/entries/schema";

const ID = "3f2b8c1e-6a4d-4f7e-9b1a-2c5d8e0f1a2b";
const AT = "2026-12-22T08:00:00.123456+00:00";
const docWith = (value: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: value }] }],
});

function parse(input: unknown) {
  return createEntrySchema.safeParse(input);
}

describe("createEntrySchema", () => {
  it("cukup dengan mood saja", () => {
    expect(parse({ mood: "lelah" }).success).toBe(true);
  });

  it("menolak mood yang tidak ada", () => {
    expect(parse({ mood: "marah" }).success).toBe(false);
    expect(parse({}).success).toBe(false);
  });

  it("judul maks. 160 karakter", () => {
    expect(parse({ mood: "biasa", title: "a".repeat(160) }).success).toBe(true);
    expect(parse({ mood: "biasa", title: "a".repeat(161) }).success).toBe(false);
  });

  it("maks. 10 tag berupa uuid", () => {
    expect(parse({ mood: "biasa", tagIds: Array(10).fill(ID) }).success).toBe(true);
    expect(parse({ mood: "biasa", tagIds: Array(11).fill(ID) }).success).toBe(false);
    expect(parse({ mood: "biasa", tagIds: ["bukan-uuid"] }).success).toBe(false);
  });

  it("isi harus dokumen TipTap", () => {
    expect(parse({ mood: "biasa", content: docWith("halo") }).success).toBe(true);
    expect(parse({ mood: "biasa", content: { type: "paragraph" } }).success).toBe(false);
    expect(parse({ mood: "biasa", content: "teks biasa" }).success).toBe(false);
    expect(
      parse({ mood: "biasa", content: { type: "doc", content: [{ text: "x" }] } }).success,
    ).toBe(false);
  });

  it("isi maks. 50.000 karakter teks polos", () => {
    expect(parse({ mood: "biasa", content: docWith("a".repeat(MAX_TEXT)) }).success).toBe(true);
    expect(parse({ mood: "biasa", content: docWith("a".repeat(MAX_TEXT + 1)) }).success).toBe(
      false,
    );
  });

  it("entryAt wajib ISO dengan zona waktu", () => {
    expect(parse({ mood: "biasa", entryAt: "2026-12-22T08:00:00+07:00" }).success).toBe(true);
    expect(parse({ mood: "biasa", entryAt: "2026-12-22T01:00:00Z" }).success).toBe(true);
    expect(parse({ mood: "biasa", entryAt: "2026-12-22T08:00:00" }).success).toBe(false);
    expect(parse({ mood: "biasa", entryAt: "kemarin" }).success).toBe(false);
  });
});

describe("setEntryMoodSchema", () => {
  it("butuh id uuid dan mood valid", () => {
    expect(setEntryMoodSchema.safeParse({ id: ID, mood: "cemas" }).success).toBe(true);
    expect(setEntryMoodSchema.safeParse({ id: "1", mood: "cemas" }).success).toBe(false);
    expect(setEntryMoodSchema.safeParse({ id: ID, mood: "x" }).success).toBe(false);
  });
});

describe("toEntryInsert", () => {
  const now = new Date("2026-12-22T03:00:00Z");

  function build(input: unknown) {
    return toEntryInsert(createEntrySchema.parse(input), now);
  }

  it("date_key dihitung dalam WIB: 00.30 WIB sudah hari berikutnya", () => {
    expect(build({ mood: "biasa", entryAt: "2026-12-22T17:30:00Z" }).date_key).toBe("2026-12-23");
  });

  it("23.59 WIB masih hari yang sama", () => {
    expect(build({ mood: "biasa", entryAt: "2026-12-22T16:59:59Z" }).date_key).toBe("2026-12-22");
  });

  it("tanpa entryAt memakai waktu sekarang", () => {
    const row = build({ mood: "senang" });
    expect(row.entry_at).toBe(now.toISOString());
    expect(row.date_key).toBe("2026-12-22");
  });

  it("judul kosong disimpan null dan isi kosong jadi dokumen kosong", () => {
    const row = build({ mood: "senang", title: "   " });
    expect(row.title).toBeNull();
    expect(row.content).toEqual({ type: "doc", content: [] });
    expect(row.content_text).toBe("");
    expect(row.word_count).toBe(0);
  });

  it("content_text dan word_count diturunkan dari isi", () => {
    const row = build({
      mood: "bersyukur",
      title: " sore ",
      content: docWith("teh hangat sore ini"),
    });
    expect(row.title).toBe("sore");
    expect(row.content_text).toBe("teh hangat sore ini");
    expect(row.word_count).toBe(4);
  });

  it("prompt ikut disimpan; kosong atau tidak ada menjadi null", () => {
    expect(build({ mood: "biasa", promptText: "apa kabar hari ini?" }).prompt_text).toBe(
      "apa kabar hari ini?",
    );
    expect(build({ mood: "biasa", promptText: "  " }).prompt_text).toBeNull();
    expect(build({ mood: "biasa" }).prompt_text).toBeNull();
  });

  it("prompt maks. 200 karakter", () => {
    expect(
      createEntrySchema.safeParse({ mood: "biasa", promptText: "a".repeat(201) }).success,
    ).toBe(false);
  });

  it("tidak pernah mengisi user_id", () => {
    expect(build({ mood: "biasa" })).not.toHaveProperty("user_id");
  });
});

describe("updateEntrySchema & toEntryPatch", () => {
  const doc = (...content: unknown[]) => ({ type: "doc", content });
  const para = (text: string, marks?: unknown[]) => ({
    type: "paragraph",
    content: [{ type: "text", text, marks }],
  });

  it("menerima format ENT-5: tebal, miring, Aa, daftar", () => {
    const content = doc(
      para("halo", [{ type: "bold" }, { type: "italic" }, { type: "handwriting" }]),
      { type: "bulletList", content: [{ type: "listItem", content: [para("satu")] }] },
    );
    expect(updateEntrySchema.safeParse({ id: ID, updatedAt: AT, content }).success).toBe(true);
  });

  it.each([
    ["heading", doc({ type: "heading", attrs: { level: 1 }, content: [] })],
    ["codeBlock", doc({ type: "codeBlock" })],
    ["mark link", doc(para("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]))],
    ["mark strike", doc(para("x", [{ type: "strike" }]))],
  ])("menolak %s", (_, content) => {
    expect(updateEntrySchema.safeParse({ id: ID, updatedAt: AT, content }).success).toBe(false);
  });

  it("patch hanya berisi field yang dikirim", () => {
    expect(
      toEntryPatch(updateEntrySchema.parse({ id: ID, updatedAt: AT, title: " pagi " })),
    ).toEqual({
      title: "pagi",
    });
    expect(toEntryPatch(updateEntrySchema.parse({ id: ID, updatedAt: AT, title: "" }))).toEqual({
      title: null,
    });
    expect(toEntryPatch(updateEntrySchema.parse({ id: ID, updatedAt: AT }))).toEqual({});
  });

  it("isi baru menghitung ulang content_text dan word_count", () => {
    const patch = toEntryPatch(
      updateEntrySchema.parse({ id: ID, updatedAt: AT, content: doc(para("dua kata")) }),
    );
    expect(patch.content_text).toBe("dua kata");
    expect(patch.word_count).toBe(2);
    expect(patch).not.toHaveProperty("title");
  });
});

describe("updateEntrySchema: simpan otomatis", () => {
  it("wajib membawa updatedAt untuk cek konflik", () => {
    expect(updateEntrySchema.safeParse({ id: ID, title: "x" }).success).toBe(false);
  });

  it("cuaca maks. 40 karakter; kosong disimpan null", () => {
    expect(
      updateEntrySchema.safeParse({ id: ID, updatedAt: AT, weather: "a".repeat(41) }).success,
    ).toBe(false);
    expect(toEntryPatch(updateEntrySchema.parse({ id: ID, updatedAt: AT, weather: " " }))).toEqual({
      weather: null,
    });
    expect(
      toEntryPatch(updateEntrySchema.parse({ id: ID, updatedAt: AT, weather: " hujan " })),
    ).toEqual({ weather: "hujan" });
  });

  it("mengubah waktu entri ikut menghitung ulang date_key WIB", () => {
    const patch = toEntryPatch(
      updateEntrySchema.parse({ id: ID, updatedAt: AT, entryAt: "2026-12-22T17:30:00.000Z" }),
    );
    expect(patch).toEqual({ entry_at: "2026-12-22T17:30:00.000Z", date_key: "2026-12-23" });
  });

  it("updatedAt dan force tidak ikut ke kolom tabel", () => {
    const patch = toEntryPatch(updateEntrySchema.parse({ id: ID, updatedAt: AT, force: true }));
    expect(patch).toEqual({});
  });
});
