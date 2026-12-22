import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import { id } from "date-fns/locale";

// "hari" di feelette selalu dihitung dalam WIB, apa pun zona waktu server atau browser
export const WIB_TIMEZONE = "Asia/Jakarta";

const wib = tz(WIB_TIMEZONE);

// kunci tanggal yyyy-MM-dd untuk kolom entries.date_key
export function toDateKeyWIB(date: Date | string | number): string {
  return format(date, "yyyy-MM-dd", { in: wib });
}

export function todayWIB(now: Date = new Date()): string {
  return toDateKeyWIB(now);
}

// "rabu, 16 desember 2026": huruf kecil sesuai gaya antarmuka
export function formatLongDateWIB(date: Date | string | number): string {
  return format(date, "EEEE, d MMMM yyyy", { in: wib, locale: id }).toLowerCase();
}

// chip waktu di editor: "rabu, 16 des · 16.40"
export function formatEntryChipWIB(date: Date | string | number): string {
  return format(date, "EEEE, d MMM · HH.mm", { in: wib, locale: id }).toLowerCase();
}

// jam status simpan otomatis: "16.42"
export function formatTimeWIB(date: Date | string | number): string {
  return format(date, "HH.mm", { in: wib });
}

// nilai <input type="datetime-local"> selalu dalam WIB, apa pun zona waktu perangkat
export function toDateTimeInputWIB(date: Date | string | number): string {
  return format(date, "yyyy-MM-dd'T'HH:mm", { in: wib });
}

export function fromDateTimeInputWIB(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// format bebas dalam WIB dengan nama hari/bulan Indonesia, huruf kecil ("16", "desember 2026")
export function formatWIB(date: Date | string | number, pattern: string): string {
  return format(date, pattern, { in: wib, locale: id }).toLowerCase();
}
