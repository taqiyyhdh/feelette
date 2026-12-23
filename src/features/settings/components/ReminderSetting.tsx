"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { updateSettings } from "../actions";
import { formatReminder } from "../options";
import { SETTING_ROW, SettingError, SettingText, SettingValue } from "./SettingsSection";

const LABEL = "pengingat menulis";
// jam yang ditawarkan saat pengingat masih mati (mockup: 21.00)
const SUGGESTED_TIME = "21:00";

// SET-3: jam pengingat hanya disimpan dulu; notifikasinya menyusul setelah v1
export function ReminderSetting({ initial }: { initial: string | null }) {
  const [time, setTime] = useState(initial);
  const [open, setOpen] = useState(false);
  // dinaikkan setiap panel dibuka supaya isian jam kembali ke nilai tersimpan
  const [openCount, setOpenCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  function save(next: string | null) {
    setOpen(false);
    if (next === time) return;
    const previous = time;
    setTime(next);
    setFailed(false);
    startTransition(async () => {
      const result = await updateSettings({ reminderTime: next });
      if ("error" in result) {
        setTime(previous);
        setFailed(true);
      }
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("time");
    if (typeof value === "string" && value) save(value.slice(0, 5));
  }

  return (
    <div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpenCount((count) => count + 1);
          setOpen(true);
        }}
        className={SETTING_ROW}
      >
        <SettingText label={LABEL} description="jam menulis harian · notifikasi menyusul" />
        <SettingValue>{formatReminder(time)}</SettingValue>
      </button>
      <SettingError show={failed} />

      <Sheet open={open} onClose={() => setOpen(false)} title={LABEL}>
        <form key={openCount} onSubmit={onSubmit} className="flex flex-col gap-3.5">
          <p className="text-sm text-body">
            jamnya disimpan dulu. notifikasi pengingat akan menyusul, ya.
          </p>
          <label className="flex items-center justify-between gap-3 text-sm font-semibold">
            jam
            <input
              type="time"
              name="time"
              required
              defaultValue={time ?? SUGGESTED_TIME}
              className="min-h-12 rounded-[14px] border-[1.5px] border-line bg-card px-3 font-sans text-base text-ink"
            />
          </label>
          <Button type="submit" size="md" fullWidth>
            simpan
          </Button>
          {time && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => save(null)}
            >
              matikan pengingat
            </Button>
          )}
        </form>
      </Sheet>
    </div>
  );
}
