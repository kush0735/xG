import Link from "next/link";
import type { ReactNode } from "react";

export function Card({ children, className = "", pad = "p-5", id }: { children: ReactNode; className?: string; pad?: string; id?: string }) {
  return <section id={id} className={`min-w-0 rounded-2xl border border-line bg-panel ${pad} ${className}`}>{children}</section>;
}
export function H2({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <h2 className="mb-3.5 font-semibold tracking-wide text-[15px]">
      {children}
      {sub && <span className="ml-2.5 text-xs font-medium text-muted">{sub}</span>}
    </h2>
  );
}
export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-muted">{sub}</p>}
      </div>
      {right && <div className="ml-auto flex flex-wrap gap-2">{right}</div>}
    </div>
  );
}
export function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-[1320px] flex-col gap-5 px-4 pt-5 pb-28 sm:px-8 sm:pt-7 md:pb-12">{children}</main>;
}

const CHIP: Record<string, string> = {
  STRONG: "bg-goodbg text-good", LEAN: "bg-leanbg text-lean", "NO CLEAR": "bg-slate-800 text-slate-300", BET: "bg-goodbg text-good",
  WIN: "bg-goodbg text-good", LOSS: "bg-badbg text-bad", "HALF WIN": "bg-emerald-950 text-emerald-300", "HALF LOSS": "bg-rose-950 text-rose-300",
  CAUTION: "bg-[#3a2405] text-away", PUSH: "bg-slate-800 text-slate-300", OPEN: "bg-slate-800 text-slate-300", PASS: "bg-slate-800 text-slate-300",
};
export function Chip({ children, kind }: { children: ReactNode; kind?: string }) {
  const k = kind ?? String(children);
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${CHIP[k] ?? "bg-slate-800 text-slate-300"}`}>{children}</span>;
}
export const tierKey = (t: string | null | undefined) => (!t || t.startsWith("NO") ? "NO CLEAR" : t);
export function Tier({ t }: { t: string | null | undefined }) {
  const k = tierKey(t);
  return <Chip kind={k}>{k}</Chip>;
}
export function Stat({ label, value, sub, tone = "text-ink" }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string }) {
  return (
    <Card pad="p-[18px]">
      <div className="text-[11px] font-semibold uppercase tracking-widest text-muted">{label}</div>
      <div className={`mt-1.5 text-[28px] font-bold tnum ${tone}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-dim">{sub}</div>}
    </Card>
  );
}
/** Filter pill that is a link (filters live in the URL so pages stay server-rendered and shareable). */
export function Pill({ href, on, children }: { href: string; on?: boolean; children: ReactNode }) {
  return (
    <Link href={href} scroll={false} aria-current={on ? "true" : undefined}
      className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] ${on ? "border-acc bg-[#17223b] text-ink" : "border-line text-muted hover:text-ink"}`}>
      {children}
    </Link>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>;
}
export function Table({ head, rows, align, cards }: { head: ReactNode[]; rows: ReactNode[][]; align?: ("l" | "r" | "c")[]; cards?: ReactNode[] }) {
  const a = (i: number) => ({ l: "text-left", r: "text-right", c: "text-center" })[align?.[i] ?? "l"];
  return (
    <>
    {cards && <div className="divide-y divide-row md:hidden">{cards}</div>}
    <div className={`overflow-x-auto ${cards ? "hidden md:block" : ""}`}>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>{head.map((h, i) => <th key={i} scope="col" className={`${a(i)} whitespace-nowrap border-b border-line px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, j) => (
            <tr key={j} className="hover:bg-[#131e35]">{r.map((c, i) => <td key={i} className={`${a(i)} whitespace-nowrap border-b border-row px-3 py-2.5 tnum`}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
/** One row of a phone list: a title line, a right-hand badge, and a line of details. */
export function MobileRow({ title, right, lines }: { title: ReactNode; right?: ReactNode; lines: ReactNode[] }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0 font-semibold">{title}</div>{right && <div className="shrink-0">{right}</div>}</div>
      {lines.filter(Boolean).map((l, i) => <div key={i} className="mt-1 text-[13px] text-muted">{l}</div>)}
    </div>
  );
}
export function Loading() {
  return <div className="mx-auto max-w-[1320px] px-8 py-10 text-muted">Loading…</div>;
}
