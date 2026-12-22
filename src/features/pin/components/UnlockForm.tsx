"use client";

import { useState, useTransition } from "react";
import { MotifGlyph, type MotifPaint } from "@/features/mood/components/Motif";
import { unlockWithPin } from "../actions";
import { usePinInput } from "../hooks/usePinInput";
import { PinEntry } from "./PinEntry";
import { PinScreen } from "./PinScreen";

const MOON_PAINT: MotifPaint = {
  fill: "fill-lock-moon",
  dot: "fill-lock-moon",
  solid: "fill-logo-line",
};

const ERRORS = {
  wrong: "PIN salah. coba lagi, ya.",
  locked: "terlalu sering salah. tunggu sebentar, ya.",
  failed: "PIN belum bisa diperiksa. coba lagi sebentar, ya.",
};

// AUTH-4. next sudah disaring server (safeNextPath) dan disaring lagi di action
export function UnlockForm({ next }: { next: string }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const pin = usePinInput({ onComplete: handleComplete, disabled: pending });

  function handleComplete(value: string) {
    startTransition(async () => {
      // berhasil = redirect ke halaman asal; hasil hanya kembali saat gagal
      const result = await unlockWithPin({ pin: value, next });
      if (!result?.error) return;
      setMessage(ERRORS[result.error === "weak" ? "wrong" : result.error]);
      pin.reset();
    });
  }

  return (
    <PinScreen
      top={<MotifGlyph name="crescent" size={70} paint={MOON_PAINT} className="stroke-logo-line" />}
      title="feelette terkunci"
      subtitle="masukkan PIN untuk membuka diary"
    >
      <PinEntry
        value={pin.value}
        message={message}
        disabled={pending}
        onDigit={pin.push}
        onDelete={pin.pop}
      />
    </PinScreen>
  );
}
