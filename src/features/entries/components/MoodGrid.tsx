import { cx } from "@/lib/cx";
import { MOODS, type Mood } from "@/features/mood/constants";

type MoodGridProps = {
  // mood entri terakhir hari ini, ditandai cincin
  current: Mood | null;
  disabled: boolean;
  onPick: (mood: Mood) => void;
};

// grid 3×3 "gimana perasaanmu?" di beranda; mood selalu bertitik + berlabel
export function MoodGrid({ current, disabled, onPick }: MoodGridProps) {
  return (
    <section aria-labelledby="mood-grid-title" className="flex flex-col gap-2">
      <h2 id="mood-grid-title" className="font-hand text-xl">
        gimana perasaanmu?
      </h2>
      <div className="grid grid-cols-3 gap-2">
        {MOODS.map((mood) => {
          const isCurrent = mood === current;
          return (
            <button
              key={mood}
              type="button"
              data-mood={mood}
              disabled={disabled}
              onClick={() => onPick(mood)}
              className={cx(
                "flex h-11 items-center gap-2 rounded-full border-[1.5px] px-2.5 text-ink",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-line",
                "disabled:cursor-wait disabled:opacity-60",
                isCurrent
                  ? "border-line bg-card shadow-[0_0_0_2px_var(--page),0_0_0_4px_var(--line)]"
                  : "border-dash bg-card/60",
              )}
            >
              <span
                aria-hidden="true"
                className="size-4 shrink-0 rounded-full border-[1.2px] border-line bg-mood-dot"
              />
              <span className="truncate font-hand text-base">{mood}</span>
              {isCurrent && <span className="sr-only">(mood terakhir hari ini)</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
