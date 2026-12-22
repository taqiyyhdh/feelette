import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EntryContent } from "@/features/entries/components/EntryContent";
import type { TipTapNode } from "@/features/entries/content-text";
import { ENCOURAGEMENT, MOOD_GROUP, MOODS } from "@/features/mood/constants";

const render = (doc: TipTapNode) => renderToStaticMarkup(createElement(EntryContent, { doc }));
const text = (value: string, marks?: TipTapNode["marks"]): TipTapNode => ({
  type: "text",
  text: value,
  marks,
});
const doc = (...content: TipTapNode[]): TipTapNode => ({ type: "doc", content });

describe("EntryContent", () => {
  it("merender paragraf, tebal, miring, Aa, baris baru, dan daftar", () => {
    const html = render(
      doc(
        {
          type: "paragraph",
          content: [
            text("hari "),
            text("tenang", [{ type: "bold" }, { type: "italic" }]),
            { type: "hardBreak" },
            text("sekali", [{ type: "handwriting" }]),
          ],
        },
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [{ type: "paragraph", content: [text("teh")] }] }],
        },
      ),
    );
    expect(html).toContain("<p>hari <em><strong>tenang</strong></em><br/>");
    expect(html).toContain('<span data-handwriting="">sekali</span>');
    expect(html).toContain("<ul><li><p>teh</p></li></ul>");
  });

  it("teks berisi HTML tetap teks biasa (tidak dieksekusi)", () => {
    const html = render(doc({ type: "paragraph", content: [text('<script>alert("x")</script>')] }));
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("node dan mark di luar daftar diabaikan", () => {
    const html = render(
      doc(
        { type: "heading", content: [text("judul liar")] },
        { type: "paragraph", content: [text("aman", [{ type: "link" }])] },
      ),
    );
    expect(html).not.toContain("judul liar");
    expect(html).toContain("<p>aman</p>");
  });
});

describe("ENCOURAGEMENT", () => {
  it("setiap mood punya catatan penyemangat, huruf kecil", () => {
    for (const mood of MOODS) {
      const note = ENCOURAGEMENT[MOOD_GROUP[mood]];
      expect(note.length).toBeGreaterThan(0);
      expect(note).toBe(note.toLowerCase());
    }
  });
});
