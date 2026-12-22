import { Fragment, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { TipTapNode } from "../content-text";
import { ENTRY_PROSE } from "../prose";

function withMarks(text: string, marks: TipTapNode["marks"]): ReactNode {
  return (marks ?? []).reduce<ReactNode>((child, mark) => {
    if (mark.type === "bold") return <strong>{child}</strong>;
    if (mark.type === "italic") return <em>{child}</em>;
    if (mark.type === "handwriting") return <span data-handwriting="">{child}</span>;
    return child;
  }, text);
}

function renderNode(node: TipTapNode, key: number): ReactNode {
  const children = () => node.content?.map(renderNode);
  switch (node.type) {
    case "text":
      return <Fragment key={key}>{withMarks(node.text ?? "", node.marks)}</Fragment>;
    case "hardBreak":
      return <br key={key} />;
    case "paragraph":
      return <p key={key}>{children()}</p>;
    case "bulletList":
      return <ul key={key}>{children()}</ul>;
    case "listItem":
      return <li key={key}>{children()}</li>;
    default:
      // node di luar ENTRY_NODE_TYPES diabaikan (server sudah menolaknya saat menyimpan)
      return null;
  }
}

// isi entri dari JSON TipTap dirender sebagai elemen React biasa: teks selalu di-escape React,
// tanpa dangerouslySetInnerHTML (AGENTS aturan 8) dan tanpa memuat TipTap di halaman baca
export function EntryContent({ doc, className }: { doc: TipTapNode; className?: string }) {
  return <div className={cx(ENTRY_PROSE, className)}>{doc.content?.map(renderNode)}</div>;
}
