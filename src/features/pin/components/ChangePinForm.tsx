"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { changePin, checkPin, type PinActionError } from "../actions";
import { useCountdown } from "../hooks/useCountdown";
import { usePinInput } from "../hooks/usePinInput";
import { isWeakPin } from "../weak-pin";
import { LockoutMessage } from "./LockoutMessage";
import { PinEntry } from "./PinEntry";
import { PinScreen } from "./PinScreen";
import { Steps } from "./Steps";

const STEPS = ["PIN lama", "PIN baru", "ulangi"];

const SUBTITLES = ["masukkan PIN lama", "masukkan PIN baru", "ketik PIN baru sekali lagi"];

const ERRORS = {
  wrong: "PIN lama salah. coba lagi, ya.",
  weak: "PIN ini terlalu mudah ditebak. coba yang lain, ya.",
  same: "PIN baru harus beda dari PIN lama, ya.",
  mismatch: "PIN baru belum sama. ulangi, ya.",
  failed: "PIN belum bisa diganti. coba lagi sebentar, ya.",
};

type Step = 0 | 1 | 2;

// AUTH-7: PIN lama → PIN baru → ulangi
export function ChangePinForm() {
  const [step, setStep] = useState<Step>(0);
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const lockout = useCountdown();
  const locked = lockout.remaining > 0;
  const pin = usePinInput({ onComplete: handleComplete, disabled: pending || locked });

  function goTo(next: Step, error?: keyof typeof ERRORS) {
    pin.reset();
    setStep(next);
    setMessage(error ? ERRORS[error] : "");
  }

  // kembali ke langkah 1 bila PIN lama salah atau dijeda; ke langkah 2 bila PIN baru ditolak
  function handleError(result: PinActionError) {
    if (result.error === "weak") return goTo(1, "weak");
    setOldPin("");
    setNewPin("");
    goTo(0, result.error === "locked" ? undefined : result.error);
    if (result.error === "locked") lockout.start(result.retryAfter);
  }

  function handleComplete(value: string) {
    if (step === 0) {
      startTransition(async () => {
        const result = await checkPin({ pin: value });
        if (result) return handleError(result);
        setOldPin(value);
        goTo(1);
      });
      return;
    }

    if (step === 1) {
      if (isWeakPin(value)) return goTo(1, "weak");
      if (value === oldPin) return goTo(1, "same");
      setNewPin(value);
      return goTo(2);
    }

    if (value !== newPin) {
      setNewPin("");
      return goTo(1, "mismatch");
    }
    startTransition(async () => {
      // berhasil = redirect ke pengaturan; hasil hanya kembali saat gagal
      const result = await changePin({ oldPin, newPin, confirm: value });
      if (result?.error) handleError(result);
    });
  }

  return (
    <PinScreen
      back={
        <Link
          href="/pengaturan"
          aria-label="kembali ke pengaturan"
          className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-line bg-card text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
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
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      }
      top={<Steps steps={STEPS} current={step} />}
      title="ganti PIN"
      subtitle={SUBTITLES[step]}
      footer={
        <Link
          href="/pengaturan"
          className="inline-flex min-h-11 items-center px-3 text-[13px] font-semibold text-accent"
        >
          batal
        </Link>
      }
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
