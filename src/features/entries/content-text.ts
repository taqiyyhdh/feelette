import type { Json } from "@/lib/supabase/types";

// bentuk JSON dokumen TipTap (JSONContent), cukup untuk dibaca tanpa memuat TipTap di server
export type TipTapNode = {
  type: string;
  text?: string;
  attrs?: { [key: string]: Json | undefined };
  marks?: { type: string; attrs?: { [key: string]: Json | undefined } }[];
  content?: TipTapNode[];
};

const INLINE = new Set(["text", "hardBreak"]);

function nodeText(node: TipTapNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";

  const children = node.content ?? [];
  // paragraf berisi node inline (digabung langsung); doc dan daftar berisi blok (satu per baris)
  const separator = children.every((child) => INLINE.has(child.type)) ? "" : "\n";
  return children.map(nodeText).join(separator);
}

// teks polos untuk content_text (pencarian & hitung kata), dihitung di server (SYSTEM_DESIGN §4.3)
export function extractText(doc: TipTapNode): string {
  return nodeText(doc).trim();
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
