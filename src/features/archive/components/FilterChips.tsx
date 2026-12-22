import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { MOODS } from "@/features/mood/constants";
import type { Tag } from "@/features/tags/queries";
import { archiveHref, type ArchiveFilters } from "../schema";

function FilterChip({
  href,
  selected,
  children,
}: {
  href: string;
  selected: boolean;
  children: ReactNode;
}) {
  return (
    <li className="shrink-0">
      <Link
        href={href}
        aria-current={selected ? "true" : undefined}
        className={cx(
          "relative flex h-[34px] items-center gap-1.5 rounded-full border-[1.5px] px-3.5 font-hand text-base leading-none",
          // area sentuh 44px tanpa mengubah ukuran chip
          "before:absolute before:inset-x-0 before:-inset-y-[5px]",
          "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-line",
          selected ? "border-line bg-btn text-btn-text" : "border-dash bg-card text-ink",
        )}
      >
        {children}
      </Link>
    </li>
  );
}

// VIEW-5: filter lewat query string; satu mood dan satu tag bisa digabung
export function FilterChips({ filters, tags }: { filters: ArchiveFilters; tags: Tag[] }) {
  return (
    <nav aria-label="filter arsip" className="-mx-5">
      <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 py-[5px]">
        <FilterChip href="/arsip" selected={!filters.mood && !filters.tag}>
          semua
        </FilterChip>
        {MOODS.map((mood) => {
          const selected = filters.mood === mood;
          return (
            <FilterChip
              key={mood}
              href={archiveHref({ ...filters, mood: selected ? undefined : mood })}
              selected={selected}
            >
              <span
                aria-hidden="true"
                data-mood={mood}
                className="size-2.5 rounded-full bg-mood-dot"
              />
              {mood}
            </FilterChip>
          );
        })}
        {tags.map((tag) => {
          const selected = filters.tag === tag.id;
          return (
            <FilterChip
              key={tag.id}
              href={archiveHref({ ...filters, tag: selected ? undefined : tag.id })}
              selected={selected}
            >
              #{tag.name}
            </FilterChip>
          );
        })}
      </ul>
    </nav>
  );
}
