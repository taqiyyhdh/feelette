import { cx } from "@/lib/cx";

type KeypadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
};

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line";

function DigitKey({ digit, onDigit, disabled }: Omit<KeypadProps, "onDelete"> & { digit: string }) {
  return (
    <button
      type="button"
      onClick={() => onDigit(digit)}
      disabled={disabled}
      className={cx(
        "size-[72px] rounded-full border-[1.5px] border-key-line bg-card font-hand text-[30px] leading-none text-ink",
        "transition-opacity active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50",
        FOCUS,
      )}
    >
      {digit}
    </button>
  );
}

// papan angka layar PIN; input keyboard fisik ditangani usePinInput
export function Keypad({ onDigit, onDelete, disabled = false }: KeypadProps) {
  return (
    <div
      role="group"
      aria-label="papan angka PIN"
      className="grid grid-cols-[repeat(3,72px)] justify-center gap-x-7 gap-y-3.5"
    >
      {DIGITS.map((digit) => (
        <DigitKey key={digit} digit={digit} onDigit={onDigit} disabled={disabled} />
      ))}
      {/* slot kiri bawah sengaja kosong: login sidik jari di luar MVP */}
      <span aria-hidden="true" />
      <DigitKey digit="0" onDigit={onDigit} disabled={disabled} />
      <button
        type="button"
        aria-label="hapus angka"
        onClick={onDelete}
        disabled={disabled}
        className={cx(
          "flex size-[72px] items-center justify-center rounded-full text-ink",
          "transition-opacity active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50",
          FOCUS,
        )}
      >
        <svg
          aria-hidden="true"
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 5h11v14H9l-6-7z" />
          <path d="M13 9l4 6M17 9l-4 6" />
        </svg>
      </button>
    </div>
  );
}
