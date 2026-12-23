"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { Toggle } from "@/components/ui/Toggle";
import { updateSettings } from "../actions";
import { SettingError } from "./SettingsSection";

type SettingToggleProps = {
  name: "moodTheme" | "promptEnabled";
  label: string;
  description?: string;
  initial: boolean;
};

// toggle langsung tersimpan; bila gagal, kembali ke nilai sebelumnya
export function SettingToggle({ name, label, description, initial }: SettingToggleProps) {
  const [checked, setChecked] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked;
    setChecked(next);
    setFailed(false);
    startTransition(async () => {
      const result = await updateSettings({ [name]: next });
      if ("error" in result) {
        setChecked(!next);
        setFailed(true);
      }
    });
  }

  return (
    <div>
      <div className="flex min-h-14 items-center px-3.5 py-2">
        <Toggle className="w-full" checked={checked} onChange={onChange} description={description}>
          {label}
        </Toggle>
      </div>
      <SettingError show={failed} />
    </div>
  );
}
