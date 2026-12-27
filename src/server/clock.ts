export interface ClockUser {
  timezone: string;
  demoDayOffset: number;
}

const MS_PER_DAY = 86_400_000;

/**
 * Formats a Date into YYYY-MM-DD in the given IANA timezone.
 */
export function formatDateInZone(date: Date, timeZone: string): string {
  let safeZone = timeZone;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: safeZone }).format(date);
  } catch {
    safeZone = "UTC";
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function localDate(user: ClockUser, now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + user.demoDayOffset * MS_PER_DAY);
  return formatDateInZone(shifted, user.timezone);
}

/**
 * Returns the Monday YYYY-MM-DD for the week containing the given YYYY-MM-DD date.
 */
export function weekStartForDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = utc.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return utc.toISOString().slice(0, 10);
}

/**
 * Number of whole calendar days from dateA to dateB (dateB - dateA).
 */
export function daysBetweenDates(dateA: string, dateB: string): number {
  const [y1, m1, d1] = dateA.split("-").map(Number);
  const [y2, m2, d2] = dateB.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / MS_PER_DAY);
}
