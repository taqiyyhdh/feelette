import { Keypad } from "./Keypad";
import { PinDots } from "./PinDots";

type PinEntryProps = {
  value: string;
  // pesan galat atau jeda di antara titik dan keypad; kosong = tidak tampil
  message: string;
  disabled?: boolean;
  onDigit: (digit: string) => void;
  onDelete: () => void;
};

export function PinEntry({ value, message, disabled, onDigit, onDelete }: PinEntryProps) {
  return (
    <div className="mt-[30px] flex flex-col items-center">
      <PinDots filled={value.length} />
      {/* tinggi tetap: munculnya pesan tidak menggeser keypad */}
      <p
        aria-live="assertive"
        className="flex min-h-[38px] items-center text-center text-[13px] font-semibold text-danger"
      >
        {message}
      </p>
      <Keypad onDigit={onDigit} onDelete={onDelete} disabled={disabled} />
    </div>
  );
}
