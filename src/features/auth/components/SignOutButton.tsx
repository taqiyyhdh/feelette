import { signOut } from "../actions";

// baris "keluar" di kartu akun (mockup pengaturan); form biasa, jalan tanpa JS klien
export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="flex min-h-14 w-full items-center rounded-[16px] px-3.5 py-2 text-left text-sm font-semibold text-danger focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line"
      >
        keluar
      </button>
    </form>
  );
}
