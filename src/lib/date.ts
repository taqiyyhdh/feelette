import { tz } from "@date-fns/tz";
import { format } from "date-fns";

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
