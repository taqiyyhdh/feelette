import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DeleteEntryButton } from "@/features/entries/components/DeleteDialog";
import { EntryContent } from "@/features/entries/components/EntryContent";
import { EntryNav } from "@/features/entries/components/EntryNav";
import { getEntry, getEntryNeighbors } from "@/features/entries/queries";
import { ENCOURAGEMENT, MOOD_GROUP } from "@/features/mood/constants";
import { Motif } from "@/features/mood/components/Motif";
import { getProfile } from "@/features/settings/queries";
import { formatWIB } from "@/lib/date";

// judul entri sengaja tidak masuk judul tab (riwayat browser)
export const metadata = { title: "baca entri · feelette" };

const roundButton =
  "flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-mood-card text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

// MOOD-3, VIEW-6: baca entri dengan tema mood-nya. Bila "tema ikut mood" mati, halaman memakai
// palet dasar pink (= palet senang); chip mood tetap memakai mood entri
export default async function ReadEntryPage({ params }: PageProps<"/entri/[id]">) {
  const { id } = await params;
  const [entry, profile] = await Promise.all([getEntry(id), getProfile()]);
  if (!entry) notFound();
  const { prev, next } = await getEntryNeighbors(entry.entry_at);
  const hasText = Boolean(entry.content.content?.some((node) => node.content?.length));
  const meta = [
    formatWIB(entry.entry_at, "EEEE"),
    formatWIB(entry.entry_at, "HH.mm"),
    entry.weather,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      data-mood={profile.moodTheme ? entry.mood : "senang"}
      className="flex min-h-dvh flex-col bg-mood-paper"
    >
      <header className="flex items-center gap-2 px-3.5 pt-[50px] pb-2">
        <Link href="/" aria-label="kembali ke beranda" className={roundButton}>
          <Icon>
            <path d="M15 5l-7 7 7 7" />
          </Icon>
        </Link>
        <p className="grow text-center font-hand text-[17px] text-mood-accent">
          {profile.moodTheme && `tema ikut mood: ${entry.mood}`}
        </p>
        <Link href={`/entri/${entry.id}/edit`} aria-label="ubah entri" className={roundButton}>
          <Icon>
            <path d="M4 20h4L19 9l-4-4L4 16z" />
          </Icon>
        </Link>
        <DeleteEntryButton
          id={entry.id}
          title={entry.title}
          entryAt={entry.entry_at}
          className={roundButton}
        />
      </header>
      <div aria-hidden="true" className="mx-4 border-t-2 border-dashed border-line opacity-55" />

      <article className="mx-3.5 mt-3.5 flex grow flex-col gap-3 rounded-[22px] border-[1.5px] border-mood-line bg-mood-card px-5 py-[18px]">
        <div className="flex items-end gap-3">
          <span className="font-hand text-[60px] leading-[0.85] text-mood-accent">
            {formatWIB(entry.entry_at, "d")}
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold">{formatWIB(entry.entry_at, "MMMM yyyy")}</span>
            <span className="text-xs text-sub">{meta}</span>
          </div>
          <span
            data-mood={entry.mood}
            className="ml-auto inline-flex items-center rounded-full border-[1.5px] border-line bg-mood-dot px-3 py-[3px] font-hand text-base text-mood-on-dot"
          >
            {entry.mood}
          </span>
        </div>

        {entry.title && <h1 className="font-serif text-[26px] font-semibold">{entry.title}</h1>}
        {hasText ? (
          <EntryContent doc={entry.content} className="text-[15.5px] leading-[1.75]" />
        ) : (
          <p className="text-sm text-sub">hari ini cukup mood-nya saja yang dicatat.</p>
        )}

        {entry.tags.length > 0 && (
          <ul aria-label="tag entri" className="flex flex-wrap gap-1.5">
            {entry.tags.map((tag) => (
              <li
                key={tag.id}
                data-mood={entry.mood}
                className="rounded-full bg-mood-bg px-3 py-0.5 font-hand text-[15px] text-on-mood"
              >
                #{tag.name}
              </li>
            ))}
          </ul>
        )}

        <aside className="mt-auto flex items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-mood-accent bg-mood-note px-3.5 py-2.5">
          <Motif mood={profile.moodTheme ? entry.mood : "senang"} size={30} />
          <p className="font-hand text-lg leading-tight text-mood-note-text">
            {ENCOURAGEMENT[MOOD_GROUP[entry.mood]]}
          </p>
        </aside>
      </article>

      <div className="mx-3.5 mt-3 mb-[26px]">
        <EntryNav prev={prev} next={next} />
      </div>
    </div>
  );
}
