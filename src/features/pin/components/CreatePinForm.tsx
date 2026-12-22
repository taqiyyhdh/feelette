"use client";

import { useState, useTransition } from "react";
import { createPin, type PinActionError } from "../actions";
import { usePinInput } from "../hooks/usePinInput";
import { isWeakPin } from "../schema";
import { PinEntry } from "./PinEntry";
import { PinScreen } from "./PinScreen";
import { Steps } from "./Steps";

const STEPS = ["1. masukkan", "2. ulangi"];

const ERRORS: Record<PinActionError | "mismatch", string> = {
  weak: "PIN ini terlalu mudah ditebak. coba yang lain, ya.",
  mismatch: "PIN-nya belum sama. ulangi dari awal, ya.",
  failed: "PIN belum tersimpan. coba lagi sebentar, ya.",
};

// AUTH-3: masukkan → ulangi
export function CreatePinForm() {
  const [first, setFirst] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const pin = usePinInput({ onComplete: handleComplete, disabled: pending });

  function restart(error: keyof typeof ERRORS) {
    setFirst(null);
    setMessage(ERRORS[error]);
    pin.reset();
  }

  function handleComplete(value: string) {
    if (first === null) {
      if (isWeakPin(value)) return restart("weak");
      setFirst(value);
      setMessage("");
      pin.reset();
      return;
    }
    if (value !== first) return restart("mismatch");

    startTransition(async () => {
      // berhasil = redirect ke beranda; hasil hanya kembali saat gagal
      const result = await createPin({ pin: first, confirm: value });
      if (result?.error) restart(result.error);
    });
  }

  return (
    <PinScreen
      top={<Steps steps={STEPS} current={first === null ? 0 : 1} />}
      title="buat PIN"
      subtitle={first === null ? "4 angka untuk mengunci diary-mu" : "ketik sekali lagi, ya"}
      footer={<p className="text-xs text-sub">PIN bisa diganti kapan saja di pengaturan</p>}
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
