import { useCallback, useEffect, useRef, useState } from "react";
import { PIN_LENGTH } from "../constants";

type Options = {
  // dipanggil sekali saat angka ke-4 masuk
  onComplete: (pin: string) => void;
  disabled?: boolean;
};

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

// state PIN untuk Keypad + keyboard fisik (angka dan Backspace)
export function usePinInput({ onComplete, disabled = false }: Options) {
  const [value, setValue] = useState("");
  // ref: dua ketukan cepat sebelum render ulang tetap membaca nilai terbaru
  const valueRef = useRef("");
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  const update = useCallback((next: string) => {
    valueRef.current = next;
    setValue(next);
  }, []);

  const push = useCallback(
    (digit: string) => {
      const current = valueRef.current;
      if (disabled || current.length >= PIN_LENGTH) return;
      const next = current + digit;
      update(next);
      if (next.length === PIN_LENGTH) onCompleteRef.current(next);
    },
    [disabled, update],
  );

  const pop = useCallback(() => {
    if (disabled) return;
    update(valueRef.current.slice(0, -1));
  }, [disabled, update]);

  const reset = useCallback(() => update(""), [update]);

  useEffect(() => {
    if (disabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditable(event.target)) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        push(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        pop();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, push, pop]);

  return { value, push, pop, reset };
}
