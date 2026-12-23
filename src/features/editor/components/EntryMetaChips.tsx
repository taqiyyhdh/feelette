import { formatEntryChipWIB, fromDateTimeInputWIB, toDateTimeInputWIB } from "@/lib/date";
import type { Mood } from "@/features/mood/constants";
import { MAX_WEATHER } from "@/features/entries/limits";

type EntryMetaChipsProps = {
  entryAt: string;
  mood: Mood;
  weather: string;
  onEntryAtChange: (entryAt: string) => void;
  onWeatherChange: (weather: string) => void;
  onMoodClick: () => void;
};

const chip = "relative flex h-[30px] items-center rounded-full px-3 text-xs";

// ENT-4: waktu entri (bawaan sekarang, bisa diubah) dan cuaca opsional
export function EntryMetaChips({
  entryAt,
  mood,
  weather,
  onEntryAtChange,
  onWeatherChange,
  onMoodClick,
}: EntryMetaChipsProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <label
        className={`${chip} bg-soft text-ink focus-within:outline-2 focus-within:outline-line`}
      >
        <span aria-hidden="true">{formatEntryChipWIB(entryAt)}</span>
        {/* input asli tak terlihat di atas chip: menyentuh chip membuka pemilih waktu bawaan HP */}
        <input
          type="datetime-local"
          aria-label="waktu entri"
          value={toDateTimeInputWIB(entryAt)}
          onChange={(event) => {
            const next = fromDateTimeInputWIB(event.target.value);
            if (next) onEntryAtChange(next);
          }}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <button
        type="button"
        data-mood={mood}
        aria-label={`mood: ${mood}. ganti mood dan tag`}
        onClick={onMoodClick}
        className={`${chip} gap-1 border-[1.5px] border-line bg-mood-dot font-hand text-base text-mood-on-dot before:absolute before:inset-x-0 before:-inset-y-[7px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line`}
      >
        {mood}
        <span aria-hidden="true">▾</span>
      </button>
      <input
        type="text"
        aria-label="cuaca"
        placeholder="+ cuaca"
        maxLength={MAX_WEATHER}
        value={weather}
        onChange={(event) => onWeatherChange(event.target.value)}
        className={`${chip} field-sizing-content min-w-16 bg-weather-bg text-weather-ink outline-none placeholder:text-weather-ink focus-visible:outline-2 focus-visible:outline-line`}
      />
    </div>
  );
}
