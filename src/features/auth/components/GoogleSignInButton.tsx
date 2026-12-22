"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

export function GoogleSignInButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // kembali dari Google lewat tombol back: halaman dipulihkan dari bfcache
    // dengan tombol masih nonaktif
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function signIn() {
    setPending(true);
    setFailed(false);
    try {
      const redirectTo = new URL("/auth/callback", getPublicEnv().NEXT_PUBLIC_SITE_URL).toString();
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      // tanpa error, browser sedang berpindah ke Google
      if (!error) return;
    } catch {
      // isi error tidak ditampilkan atau dicatat (AGENTS aturan 4)
    }
    setPending(false);
    setFailed(true);
  }

  return (
    <>
      <Button size="xl" fullWidth onClick={signIn} disabled={pending} aria-busy={pending}>
        <span
          aria-hidden="true"
          className="flex size-[30px] items-center justify-center rounded-full bg-google-badge font-sans text-[15px] font-bold text-google-badge-text"
        >
          G
        </span>
        masuk dengan Google
      </Button>
      {failed && (
        <p role="alert" className="text-center text-sm text-danger">
          google belum bisa dibuka. coba lagi, ya.
        </p>
      )}
    </>
  );
}
