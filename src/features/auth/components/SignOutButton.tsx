"use client";

import { clearAllDrafts } from "@/features/editor/draft";
import { signOut } from "../actions";

// baris "keluar" di kartu akun (mockup pengaturan). Form biasa (jalan tanpa JS); dengan JS,
// draf entri di perangkat ikut dihapus sebelum keluar (SYSTEM_DESIGN §4.3)
export function SignOutButton() {
  return (
    <form action={signOut} onSubmit={() => clearAllDrafts(localStorage)}>
      <button
        type="submit"
        className="flex min-h-14 w-full items-center rounded-[16px] px-3.5 py-2 text-left text-sm font-semibold text-danger focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line"
      >
        keluar
      </button>
    </form>
  );
}
