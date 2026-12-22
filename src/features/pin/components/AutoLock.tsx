"use client";

import { useAutoLock } from "../hooks/useAutoLock";

// dipasang sekali di layout (app); tidak menampilkan apa pun
export function AutoLock({ ttlSeconds }: { ttlSeconds: number }) {
  useAutoLock(ttlSeconds);
  return null;
}
