import Link from "next/link";
import type { Pick, Projection } from "@/lib/data";
import { etWhen, pct, score, num } from "@/lib/fmt";
import { Tier } from "@/components/ui";

export const matchHref = (id: string) => `/match/${encodeURIComponent(id)}`;

export function GameCard({ g, best }: { g: Projection; best?: Pick }) {
  const top = Math.max(g.ph, g.pd, g.pa);
  const box = (v: number, label: string) => (
    <div className={`rounded-lg border p-2 text-center ${v === top ? "border-acc bg-[#0e3a4a] text-[#e0f7ff]" : "border-line bg-panel2 text-slate-300"}`}>
      <div className="text-[11px] opacity-80">{label}</div>
      <div className="text-lg font-bold tnum">{pct(v)}</div>
    </div>
  );
  const mk = g.mk_ph != null ? `${pct(g.mk_ph)} / ${pct(g.mk_pd)} / ${pct(g.mk_pa)}` : "—";
  return (
    <article className="flex flex-col gap-3.5 rounded-2xl border border-line bg-panel p-4 sm:p-[18px]">
      <div className="flex items-center justify-between text-xs text-muted">
        <span><b className="text-ink">{g.lg}</b> · {etWhen(g.kickoff)}</span>
        <Tier t={g.tier} />
      </div>
      <Link href={matchHref(g.game_id)} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
        <div><div className="truncate text-lg font-bold sm:text-xl">{g.home}</div><div className="text-xs text-dim">xG {num(g.model_lh)}</div></div>
        <div className="text-center text-xl font-bold text-acc tnum">{score(g.score)}</div>
        <div className="text-right"><div className="truncate text-lg font-bold sm:text-xl">{g.away}</div><div className="text-xs text-dim">xG {num(g.model_la)}</div></div>
      </Link>
      <div className="grid grid-cols-3 gap-2">{box(g.ph, "Home")}{box(g.pd, "Draw")}{box(g.pa, "Away")}</div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 text-[13px]">
        <dt className="text-muted">Call</dt><dd className="font-semibold">{g.winner_call.replace("No clear winner · ", "")}</dd>
        <dt className="text-muted">Spread</dt><dd>{g.ah_call ? <>{g.ah_call} · {pct(g.ah_p)} <span className="text-[11px] text-dim">projection</span></> : <span className="text-muted">Lines not posted yet</span>}</dd>
        <dt className="text-muted">Total</dt><dd>{g.tot_call ? `${g.tot_call} · ${pct(g.tot_p)}` : "—"}</dd>
        <dt className="text-muted">{g.sharp ?? "Market"}</dt><dd className="text-muted tnum">{mk}</dd>
      </dl>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className={`flex-[1_1_200px] rounded-lg border px-3 py-2 text-[13px] font-semibold ${best ? "border-cyan-800 bg-leanbg text-sky-300" : "border-line bg-panel2 text-muted"}`}>
          Best bet: {best ? `${best.label} · ${best.pick}${best.am ? ` ${best.am}` : ""}${best.book ? ` ${best.book}` : ""}${best.ev != null ? ` · EV ${(best.ev * 100).toFixed(1)}%` : ""}` : "No play"}
        </span>
        <Link href={matchHref(g.game_id)} className="rounded-lg border border-line px-3.5 py-2 text-[13px] font-semibold text-acc hover:text-cyan-200">Open match →</Link>
      </div>
    </article>
  );
}
