import { getSchema } from "@tiptap/react";
import { describe, expect, it } from "vitest";
import { ENTRY_EXTENSIONS } from "@/features/editor/extensions";
import { ENTRY_MARK_TYPES, ENTRY_NODE_TYPES } from "@/features/entries/schema";

// editor tidak boleh menghasilkan isi yang ditolak server (atau tidak dikenal halaman baca)
describe("ENTRY_EXTENSIONS", () => {
  const schema = getSchema(ENTRY_EXTENSIONS);

  it("node editor sama persis dengan ENTRY_NODE_TYPES", () => {
    expect(Object.keys(schema.nodes).sort()).toEqual([...ENTRY_NODE_TYPES].sort());
  });

  it("mark editor sama persis dengan ENTRY_MARK_TYPES", () => {
    expect(Object.keys(schema.marks).sort()).toEqual([...ENTRY_MARK_TYPES].sort());
  });
});
