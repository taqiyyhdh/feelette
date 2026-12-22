import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { promptForDate } from "@/content/prompts";
import { TodayCard } from "@/features/entries/components/TodayCard";
import { TodayWriter } from "@/features/entries/components/TodayWriter";
import { getTodayEntries } from "@/features/entries/queries";
import { MotifGlyph } from "@/features/mood/components/Motif";
import { lockDiary } from "@/features/pin/actions";
import { getProfile } from "@/features/settings/queries";
import { getTags } from "@/features/tags/queries";
import { formatLongDateWIB, todayWIB } from "@/lib/date";

export const metadata = { title: "hari ini · feelette" };

// ENT-1: tanggal, prompt, grid mood, pratinjau entri hari ini, tombol simpan entri
export default async function TodayPage() {
  const [entries, profile, tags] = await Promise.all([getTodayEntries(), getProfile(), getTags()]);
  const latest = entries[0];
  const now = new Date();

  return (
    <div className="flex min-h-full flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <div className="flex flex-col">
          <p className="text-xs font-medium text-sub">{formatLongDateWIB(now)}</p>
          <div className="flex items-center gap-2">
            <h1 className="font-hand text-[44px] leading-[1.1]">hari ini</h1>
            <MotifGlyph
              name="sparkle"
              size={28}
              paint={{ fill: "fill-card", dot: "fill-card", solid: "fill-logo-line" }}
              className="stroke-logo-line"
            />
          </div>
        </div>
        <form action={lockDiary.bind(null, "/")}>
          <IconButton type="submit" label="kunci diary">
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
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </IconButton>
        </form>
      </header>

      <TodayWriter
        initialPrompt={profile.promptEnabled ? promptForDate(todayWIB(now)) : null}
        currentMood={latest?.mood ?? null}
        tags={tags}
      />

      <TodayCard entry={latest} />

      {latest && (
        <Link href={`/entri/${latest.id}`} className={buttonClasses({ fullWidth: true })}>
          simpan entri
          <MotifGlyph
            name="sparkle"
            size={20}
            paint={{ fill: "fill-none", dot: "fill-none", solid: "fill-btn-text" }}
            className="stroke-btn-text"
          />
        </Link>
      )}
    </div>
  );
}
