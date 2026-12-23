"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { seedDemo } from "../actions";

// DEMO-1. signInAnonymously dipanggil dari browser, bukan Server Action, supaya batas
// login tamu per IP dari Supabase berlaku per pengunjung (SYSTEM_DESIGN §4.5)
export function DemoSignInButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // kembali ke /masuk lewat tombol back: halaman dipulihkan dari bfcache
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
      const { error } = await createClient().auth.signInAnonymously();
      if (!error) {
        // cookie sesi sudah ditulis klien browser, jadi action ikut membawanya.
        // berhasil = redirect ke /kunci; hasil hanya kembali saat gagal
        const result = await seedDemo();
        if (!result?.error) return;
      }
    } catch {
      // isi error tidak ditampilkan atau dicatat (AGENTS aturan 4)
    }
    setPending(false);
    setFailed(true);
  }

  return (
    <>
      <Button
        variant="secondary"
        size="xl"
        fullWidth
        onClick={signIn}
        disabled={pending}
        aria-busy={pending}
      >
        coba demo
      </Button>
      {failed && (
        <p role="alert" className="text-center text-sm text-danger">
          demo belum bisa dibuka. coba lagi sebentar lagi, ya.
        </p>
      )}
    </>
  );
}
