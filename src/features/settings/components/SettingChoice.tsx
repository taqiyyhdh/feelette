"use client";

import { useState, useTransition } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { cx } from "@/lib/cx";
import { updateSettings } from "../actions";
import type { SettingsInput } from "../schema";
import { SETTING_ROW, SettingError, SettingText, SettingValue } from "./SettingsSection";

type SettingChoiceProps<T extends string | number> = {
  name: "themeMode" | "fontSize" | "autoLockMinutes";
  label: string;
  description?: string;
  options: { value: T; label: string }[];
  initial: T;
};

// baris dengan nilai di kanan; diketuk membuka panel pilihan. Memilih = langsung tersimpan
export function SettingChoice<T extends string | number>({
  name,
  label,
  description,
  options,
  initial,
}: SettingChoiceProps<T>) {
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  const current = options.find((option) => option.value === value);

  function choose(next: T) {
    setOpen(false);
    if (next === value) return;
    const previous = value;
    setValue(next);
    setFailed(false);
    startTransition(async () => {
      // nama dan nilai berpasangan sesuai props; divalidasi lagi dengan Zod di server
      const result = await updateSettings({ [name]: next } as SettingsInput);
      if ("error" in result) {
        setValue(previous);
        setFailed(true);
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={SETTING_ROW}
      >
        <SettingText label={label} description={description} />
        <SettingValue>{current?.label}</SettingValue>
      </button>
      <SettingError show={failed} />

      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={String(option.value)}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => choose(option.value)}
                className={cx(
                  "flex min-h-12 items-center justify-between rounded-[14px] border-[1.5px] border-line px-4 text-left text-sm font-semibold",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line",
                  selected ? "bg-soft" : "bg-card",
                )}
              >
                {option.label}
                {selected && (
                  <span aria-hidden="true" className="font-hand text-[19px] text-accent">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}
