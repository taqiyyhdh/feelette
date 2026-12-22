import { formatWait } from "../format-wait";

// AUTH-5. Bagian waktu memakai role="timer" (tidak dibacakan ulang tiap detik); pembaca
// layar cukup mendengar kalimatnya sekali saat jeda dimulai
export function LockoutMessage({ seconds }: { seconds: number }) {
  return (
    <>
      terlalu sering salah.{" "}
      <span role="timer" aria-live="off">
        coba lagi dalam {formatWait(seconds)}.
      </span>
    </>
  );
}
