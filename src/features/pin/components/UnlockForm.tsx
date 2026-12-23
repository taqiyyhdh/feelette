"use client";

import { useState, useTransition } from "react";
import { MotifGlyph, type MotifPaint } from "@/features/mood/components/Motif";
import { unlockWithPin } from "../actions";
import { useCountdown } from "../hooks/useCountdown";
import { usePinInput } from "../hooks/usePinInput";
import { ForgotPinButton } from "./ForgotPinButton";
import { LockoutMessage } from "./LockoutMessage";
import { PinEntry } from "./PinEntry";
import { PinScreen } from "./PinScreen";

const MOON_PAINT: MotifPaint = {
  fill: "fill-lock-moon",
  dot: "fill-lock-moon",
  solid: "fill-logo-line",
};

const ERRORS = {
  wrong: "PIN salah. coba lagi, ya.",
  failed: "PIN belum bisa diperiksa. coba lagi sebentar, ya.",
};

// AUTH-4, AUTH-5, AUTH-6. next sudah disaring server (safeNextPath) dan disaring lagi di action
export function UnlockForm({ next, demoPin }: { next: string; demoPin?: string }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const lockout = useCountdown();
  const locked = lockout.remaining > 0;
  const pin = usePinInput({ onComplete: handleComplete, disabled: pending || locked });

  function handleComplete(value: string) {
    startTransition(async () => {
      // berhasil = redirect ke halaman asal; hasil hanya kembali saat gagal
      const result = await unlockWithPin({ pin: value, next });
      if (!result?.error) return;
      pin.reset();
      if (result.error === "locked") {
        setMessage("");
        lockout.start(result.retryAfter);
      } else {
        setMessage(ERRORS[result.error === "failed" ? "failed" : "wrong"]);
      }
    });
  }

  return (
    <PinScreen
      top={<MotifGlyph name="crescent" size={70} paint={MOON_PAINT} className="stroke-logo-line" />}
      title="feelette terkunci"
      subtitle={
        demoPin
          ? `masukkan PIN demo ${demoPin} untuk membuka diary`
          : "masukkan PIN untuk membuka diary"
      }
      footer={demoPin ? undefined : <ForgotPinButton />}
    >
      <PinEntry
        value={pin.value}
        message={locked ? <LockoutMessage seconds={lockout.remaining} /> : message}
        disabled={pending || locked}
        onDigit={pin.push}
        onDelete={pin.pop}
      />
    </PinScreen>
  );
}
