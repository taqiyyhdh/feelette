import { useCallback, useEffect, useRef, useState } from "react";

// hitung mundur detik untuk jeda PIN (AUTH-5); dihitung dari jam perangkat supaya tetap
// tepat walau timer tertunda saat tab di latar belakang
export function useCountdown() {
  const [remaining, setRemaining] = useState(0);
  const untilRef = useRef(0);
  const active = remaining > 0;

  const start = useCallback((seconds: number) => {
    untilRef.current = Date.now() + seconds * 1000;
    setRemaining(Math.ceil(seconds));
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((untilRef.current - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(id);
  }, [active]);

  return { remaining, start };
}
