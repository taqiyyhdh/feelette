import Link from "next/link";
import { cx } from "@/lib/cx";
import type { Mood, MoodGroup } from "@/features/mood/constants";
import { groupCounts, type MoodCounts } from "../recap";

// warna bar mengikuti mockup: positif = senang, netral = biasa, berat = sedih
const SEGMENTS: { group: MoodGroup; mood: Mood }[] = [
  { group: "positif", mood: "senang" },
  { group: "netral", mood: "biasa" },
  { group: "berat", mood: "sedih" },
];

// VIEW-2: perbandingan positif / netral / berat bulan ini
export function RecapCard({ moodCounts, href }: { moodCounts: MoodCounts; href: string }) {
  const groups = groupCounts(moodCounts);
  const total = groups.positif + groups.netral + groups.berat;
  const segments = SEGMENTS.filter(({ group }) => groups[group] > 0);

  return (
    <Link
      href={href}
      className="flex flex-col gap-2 rounded-[18px] border-[1.5px] border-line bg-card px-4 py-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
    >
      <span className="flex items-baseline justify-between">
        <span className="font-hand text-xl">rekap mood bulan ini</span>
        <span className="text-xs font-semibold text-accent">lihat lengkap →</span>
      </span>
      <div
        aria-hidden="true"
        className="flex h-4 overflow-hidden rounded-lg border-[1.5px] border-line bg-card"
      >
        {segments.map(({ group, mood }, index) => (
          <div
            key={group}
            data-mood={mood}
            className={cx("bg-mood-dot", index > 0 && "border-l-[1.5px] border-line")}
            style={{ width: `${(groups[group] / total) * 100}%` }}
          />
        ))}
      </div>
      {total === 0 ? (
        <span className="text-xs text-body">
          belum ada entri bulan ini. warnanya muncul saat kamu menulis.
        </span>
      ) : (
        <span className="flex justify-between text-xs text-body">
          <span>
            <strong className="text-accent">{groups.positif}</strong> positif
          </span>
          <span>
            <strong>{groups.netral}</strong> netral
          </span>
          <span>
            <strong data-mood="sedih" className="text-mood-accent">
              {groups.berat}
            </strong>{" "}
            berat
          </span>
        </span>
      )}
    </Link>
  );
}
