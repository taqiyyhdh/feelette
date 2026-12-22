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
