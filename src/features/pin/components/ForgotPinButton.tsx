"use client";

import { clearAllDrafts } from "@/features/editor/draft";
import { forgotPin } from "../actions";

// AUTH-6, tautan "lupa PIN?" di layar kunci. Form biasa (jalan tanpa JS); lupa PIN berarti
// keluar akun, jadi draf entri di perangkat ikut dihapus
export function ForgotPinButton() {
  return (
    <form action={forgotPin} onSubmit={() => clearAllDrafts(localStorage)}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center px-3 text-[13px] font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
      >
        lupa PIN?
      </button>
    </form>
  );
}
