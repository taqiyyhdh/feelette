import { useEffect } from "react";
import { keepUnlocked, lockDiary } from "../actions";

// sentuhan, ketikan, dan guliran dihitung sebagai aktif
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
const CHECK_INTERVAL_MS = 5_000;

// AUTH-4: kunci otomatis setelah tidak aktif selama ttlSeconds (pengaturan kunci otomatis).
// Waktu di latar belakang juga dihitung tidak aktif: timer ditunda browser, jadi batasnya
// diperiksa lagi saat tab terlihat. Server tetap memegang batas lewat cookie fl_unlock
// (proxy.ts); hook ini membuat kunci terjadi tepat waktu tanpa menunggu klik berikutnya.
export function useAutoLock(ttlSeconds: number) {
  useEffect(() => {
    const ttl = ttlSeconds * 1000;
    let lastActivity = Date.now();
    let lastKeepAlive = lastActivity;
    let locking = false;

    function lock() {
      if (locking) return;
      locking = true;
      // berhasil = pindah ke /kunci; gagal (mis. jaringan) = coba lagi di pemeriksaan berikutnya
      lockDiary(window.location.pathname + window.location.search).catch(() => {
        locking = false;
      });
    }

    function check() {
      if (Date.now() - lastActivity >= ttl) lock();
    }

    function onActivity() {
      const now = Date.now();
      // sentuhan pertama setelah lama ditinggal tidak boleh membatalkan kunci
      if (now - lastActivity >= ttl) return lock();
      lastActivity = now;
      // perpanjang cookie di server paling sering tiap setengah batas
      if (now - lastKeepAlive >= ttl / 2) {
        lastKeepAlive = now;
        keepUnlocked()
          .then(({ unlocked }) => {
            if (!unlocked) lock();
          })
          .catch(() => {});
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") check();
    }

    const options = { capture: true, passive: true };
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity, options);
    document.addEventListener("visibilitychange", onVisibilityChange);
    // halaman dipulihkan dari bfcache (tombol kembali) setelah lama ditinggal
    window.addEventListener("pageshow", check);
    const interval = setInterval(check, CHECK_INTERVAL_MS);

    return () => {
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity, options);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pageshow", check);
      clearInterval(interval);
    };
  }, [ttlSeconds]);
}
