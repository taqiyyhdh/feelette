import { forgotPin } from "../actions";

// AUTH-6, tautan "lupa PIN?" di layar kunci; form biasa, jalan tanpa JS klien
export function ForgotPinButton() {
  return (
    <form action={forgotPin}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center px-3 text-[13px] font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
      >
        lupa PIN?
      </button>
    </form>
  );
}
