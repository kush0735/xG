export const TZ = "America/New_York";

/** YYYY-MM-DD of a moment in Eastern time. */
export function etDay(d: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));
}
export function etTime(d: Date | string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(d));
}
export function etDate(d: Date | string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "numeric", day: "numeric" }).format(new Date(d));
}
export function etWhen(d: Date | string) {
  return `${etDate(d)} · ${etTime(d)}`;
}
export const pct = (p: number | null | undefined, digits = 0) => (p == null ? "—" : `${(p * 100).toFixed(digits)}%`);
export const num = (v: number | null | undefined, digits = 2) => (v == null ? "—" : Number(v).toFixed(digits));
export const signed = (v: number | null | undefined, digits = 1) => (v == null ? "—" : `${v >= 0 ? "+" : ""}${Number(v).toFixed(digits)}`);
export const score = (s: string | null | undefined) => (s ?? "").replace(" - ", " – ");

/** Pretty line: half lines stay as they are, quarter lines kept for older logs. */
export const line = (v: number | null | undefined) => (v == null ? "" : `${v > 0 ? "+" : ""}${v}`);

/** 1 -> 1st, 2 -> 2nd, 11 -> 11th. Non-numbers come back unchanged. */
export function ordinal(v: string | number | null | undefined) {
  const n = Number(v);
  if (v === "" || v == null || !Number.isFinite(n)) return String(v ?? "");
  const t = n % 100, o = n % 10;
  return `${n}${t >= 11 && t <= 13 ? "th" : o === 1 ? "st" : o === 2 ? "nd" : o === 3 ? "rd" : "th"}`;
}

/** "in 2h 15m", "in 3d", "kicked off" relative to now. */
export function until(kickoff: string, now: number) {
  const m = Math.round((new Date(kickoff).getTime() - now) / 60000);
  if (m <= 0) return m > -130 ? "live now" : "kicked off";
  if (m < 60) return `in ${m}m`;
  if (m < 24 * 60) return `in ${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ""}`.trim();
  return `in ${Math.round(m / 1440)}d`;
}
