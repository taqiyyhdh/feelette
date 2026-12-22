"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type ToolProps = {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
};

function Tool({ label, active, disabled, onClick, children }: ToolProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // pertahankan seleksi di editor saat tombol disentuh
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cx(
        "flex h-11 items-center justify-center rounded-xl border-[1.5px] text-ink",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line disabled:opacity-50",
        active ? "border-line bg-card text-accent" : "border-transparent",
      )}
    >
      {children}
    </button>
  );
}

// ENT-5: tebal, miring, Aa (tulisan tangan), daftar berpoin; # membuka panel tag (MOOD-5)
export function Toolbar({ editor, onTags }: { editor: Editor | null; onTags: () => void }) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      handwriting: editor?.isActive("handwriting") ?? false,
      bulletList: editor?.isActive("bulletList") ?? false,
    }),
  });
  const run = (command: (chain: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) =>
    editor && command(editor.chain().focus()).run();
  const disabled = !editor;

  return (
    <div
      role="toolbar"
      aria-label="format teks"
      className="grid h-[72px] shrink-0 grid-cols-5 items-center gap-2 px-6 pt-1 pb-3.5"
    >
      <Tool
        label="tebal"
        active={active?.bold ?? false}
        disabled={disabled}
        onClick={() => run((c) => c.toggleBold())}
      >
        <span className="font-serif text-[19px] font-bold">B</span>
      </Tool>
      <Tool
        label="miring"
        active={active?.italic ?? false}
        disabled={disabled}
        onClick={() => run((c) => c.toggleItalic())}
      >
        <span className="font-serif text-[19px] italic">I</span>
      </Tool>
      <Tool
        label="tulisan tangan"
        active={active?.handwriting ?? false}
        disabled={disabled}
        onClick={() => run((c) => c.toggleHandwriting())}
      >
        <span className="font-hand text-xl">Aa</span>
      </Tool>
      <Tool
        label="daftar"
        active={active?.bulletList ?? false}
        disabled={disabled}
        onClick={() => run((c) => c.toggleBulletList())}
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
        </svg>
      </Tool>
      {/* MOOD-5: membuka panel mood & tag */}
      <button
        type="button"
        aria-label="tag"
        aria-haspopup="dialog"
        onClick={onTags}
        className="flex h-11 items-center justify-center rounded-xl text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 4L7 20M17 4l-2 16M4 9h16M3 15h16" />
        </svg>
      </button>
    </div>
  );
}
