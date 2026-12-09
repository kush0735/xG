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
