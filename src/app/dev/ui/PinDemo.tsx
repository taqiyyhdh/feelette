"use client";

import { useState } from "react";
import { Keypad } from "@/features/pin/components/Keypad";
import { PinDots } from "@/features/pin/components/PinDots";
import { Steps } from "@/features/pin/components/Steps";
import { usePinInput } from "@/features/pin/hooks/usePinInput";

export function PinDemo() {
  const [done, setDone] = useState(false);
  const pin = usePinInput({ onComplete: () => setDone(true) });

  return (
    <div className="flex flex-col items-center gap-6">
      <Steps steps={["PIN lama", "PIN baru", "ulangi"]} current={1} />
      <PinDots filled={pin.value.length} />
      <p role="status" className="min-h-5 text-sm text-sub">
        {done ? "4 angka terisi" : ""}
      </p>
      <Keypad
        onDigit={pin.push}
        onDelete={() => {
          pin.pop();
          setDone(false);
        }}
      />
    </div>
  );
}
