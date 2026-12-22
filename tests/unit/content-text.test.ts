import { describe, expect, it } from "vitest";
import { countWords, extractText, type TipTapNode } from "@/features/entries/content-text";

const text = (value: string, marks?: TipTapNode["marks"]): TipTapNode => ({
  type: "text",
  text: value,
  marks,
});
const paragraph = (...content: TipTapNode[]): TipTapNode => ({ type: "paragraph", content });
const doc = (...content: TipTapNode[]): TipTapNode => ({ type: "doc", content });

describe("extractText", () => {
  it("dokumen kosong menghasilkan string kosong", () => {
    expect(extractText({ type: "doc" })).toBe("");
    expect(extractText(doc())).toBe("");
    expect(extractText(doc(paragraph()))).toBe("");
  });

  it("paragraf dipisah baris baru", () => {
    expect(extractText(doc(paragraph(text("pagi cerah")), paragraph(text("teh hangat"))))).toBe(
      "pagi cerah\nteh hangat",
    );
  });

  it("mark tebal dan tulisan tangan tidak mengubah teks", () => {
    const content = doc(
      paragraph(
        text("hari "),
        text("ini", [{ type: "bold" }]),
        text(" tenang", [{ type: "handwriting" }]),
      ),
    );
    expect(extractText(content)).toBe("hari ini tenang");
  });

  it("hardBreak menjadi baris baru", () => {
    expect(extractText(doc(paragraph(text("satu"), { type: "hardBreak" }, text("dua"))))).toBe(
      "satu\ndua",
    );
  });

  it("daftar berpoin bertingkat menjadi satu item per baris", () => {
    const item = (...content: TipTapNode[]): TipTapNode => ({ type: "listItem", content });
    const list = (...content: TipTapNode[]): TipTapNode => ({ type: "bulletList", content });
    const content = doc(
      paragraph(text("hal kecil:")),
      list(
        item(paragraph(text("jalan sore")), list(item(paragraph(text("lihat awan"))))),
        item(paragraph(text("tidur cukup"))),
      ),
    );
    expect(extractText(content)).toBe("hal kecil:\njalan sore\nlihat awan\ntidur cukup");
  });

  it("node tak dikenal tanpa isi diabaikan", () => {
    expect(
      extractText(doc(paragraph(text("a")), { type: "horizontalRule" }, paragraph(text("b")))),
    ).toBe("a\n\nb");
  });
});

describe("countWords", () => {
  it.each([
    ["", 0],
    ["   ", 0],
    ["satu", 1],
    ["satu  dua", 2],
    ["satu\ndua\n\ntiga", 3],
    ["  awal dan akhir  ", 3],
  ])("%j → %i kata", (input, expected) => {
    expect(countWords(input)).toBe(expected);
  });
});
