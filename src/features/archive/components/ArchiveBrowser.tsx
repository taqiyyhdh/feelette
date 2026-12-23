"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { formatMonthTitle } from "@/features/calendar/month";
import { EmptyState } from "@/features/mood/components/EmptyState";
import { cx } from "@/lib/cx";
import { searchArchive } from "../actions";
import { groupByMonth } from "../group";
import type { ArchivePage } from "../queries";
import { MAX_QUERY } from "../limits";
import type { ArchiveFilters } from "../schema";
import { ArchiveCard } from "./ArchiveCard";

function merge(current: ArchivePage, next: ArchivePage): ArchivePage {
  return {
    entries: [...current.entries, ...next.entries],
    nextCursor: next.nextCursor,
    monthCounts: { ...current.monthCounts, ...next.monthCounts },
  };
}

// VIEW-5: kolom cari + daftar per bulan + "muat lebih banyak".
// Halaman pertama dirender server; kata yang dicari hanya disimpan di state, tidak di URL
export function ArchiveBrowser({
  initial,
  filters,
  filterBar,
}: {
  initial: ArchivePage;
  filters: ArchiveFilters;
  // chip filter (server component) di antara kolom cari dan daftar
  filterBar: ReactNode;
}) {
  const [input, setInput] = useState("");
  // kata yang sedang dipakai; "" = daftar biasa
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  // filter berubah (navigasi chip): halaman baru dari server dipakai bila tidak sedang mencari
  const [shownInitial, setShownInitial] = useState(initial);
  if (initial !== shownInitial) {
    setShownInitial(initial);
    if (!query) setResult(initial);
  }

  function run(q: string, cursor?: ArchivePage["nextCursor"]) {
    startTransition(async () => {
      const page = await searchArchive({
        q,
        mood: filters.mood,
        tag: filters.tag,
        cursor: cursor ?? undefined,
      });
      if ("error" in page) {
        setFailed(true);
        return;
      }
      setFailed(false);
      setResult((current) => (cursor ? merge(current, page) : page));
    });
  }

  // pencarian yang aktif diulang dengan filter baru
  const filterKey = `${filters.mood ?? ""}|${filters.tag ?? ""}`;
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    lastFilterKey.current = filterKey;
    if (query) run(query);
    // run sengaja tidak masuk dependensi: hanya perubahan filter yang memicu ulang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, query]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = input.trim();
    setQuery(q);
    if (q) run(q);
    else setResult(initial);
  }

  function onChange(value: string) {
    setInput(value);
    // mengosongkan kolom kembali ke daftar awal
    if (!value.trim() && query) {
      setQuery("");
      setFailed(false);
      setResult(initial);
    }
  }

  const filtered = Boolean(query || filters.mood || filters.tag);

  return (
    <>
      <form
        role="search"
        onSubmit={onSubmit}
        className="flex h-12 shrink-0 items-center gap-2.5 rounded-3xl border-[1.5px] border-line bg-card px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-line"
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
          className="shrink-0 text-sub"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4 4" />
        </svg>
        <input
          type="search"
          name="q"
          aria-label="cari entri"
          placeholder="cari kata di judul atau isi"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={MAX_QUERY}
          value={input}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 grow bg-transparent text-sm text-ink outline-none placeholder:text-sub"
        />
      </form>

      {filterBar}

      {failed && (
        <p role="alert" className="text-sm text-body">
          arsip belum bisa dimuat. coba lagi sebentar lagi, ya.
        </p>
      )}

      <div aria-busy={pending} className={cx("flex flex-col gap-3", pending && "opacity-60")}>
        {result.entries.length === 0 ? (
          filtered ? (
            <EmptyState>tidak ada entri yang cocok. coba kata atau filter lain?</EmptyState>
          ) : (
            <EmptyState>
              belum ada cerita di sini.{" "}
              <Link href="/" className="text-accent underline underline-offset-4">
                mau mulai menulis?
              </Link>
            </EmptyState>
          )
        ) : (
          groupByMonth(result.entries).map(({ month, entries }) => (
            <section
              key={month}
              aria-label={formatMonthTitle(month)}
              className="flex flex-col gap-2.5"
            >
              <h2 className="font-hand text-lg text-sub">
                {formatMonthTitle(month)} · {result.monthCounts[month] ?? entries.length} entri
              </h2>
              {entries.map((entry) => (
                <ArchiveCard key={entry.id} entry={entry} />
              ))}
            </section>
          ))
        )}

        {result.nextCursor && (
          <Button
            variant="secondary"
            size="md"
            className="self-center"
            disabled={pending}
            onClick={() => run(query, result.nextCursor)}
          >
            muat lebih banyak
          </Button>
        )}
      </div>
    </>
  );
}
