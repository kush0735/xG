import { etTime, etDate } from "@/lib/fmt";

export type OddsRow = { book: string; market: string; outcome: string; point: number | null; price: number; pulled_at: string };

/** Sharp (Pinnacle) no-vig 1X2 probabilities over time, one line per outcome. */
export function PriceChart(props: { rows: OddsRow[]; home: string; away: string }) {
  // two drawings so the axis text stays readable: a narrow one for phones, a wide one for larger screens
  return (
    <>
      <div className="sm:hidden"><Chart {...props} W={340} H={190} /></div>
      <div className="hidden sm:block"><Chart {...props} W={560} H={200} /></div>
    </>
  );
}

function Chart({ rows, home, away, W, H }: { rows: OddsRow[]; home: string; away: string; W: number; H: number }) {
  const pin = rows.filter((r) => r.book === "pinnacle" && r.market === "h2h");
  // carry the latest price of each outcome forward at every timestamp where something moved
  const times = [...new Set(pin.map((r) => r.pulled_at))].sort();
  const cur: Record<string, number> = {};
  const pts: { t: number; h: number; d: number; a: number }[] = [];
  for (const t of times) {
    for (const r of pin.filter((x) => x.pulled_at === t)) cur[r.outcome] = Number(r.price);
    if (cur.home && cur.draw && cur.away) {
      const ih = 1 / cur.home, id = 1 / cur.draw, ia = 1 / cur.away, s = ih + id + ia;
      pts.push({ t: new Date(t).getTime(), h: ih / s, d: id / s, a: ia / s });
    }
  }
  if (pts.length < 2) {
    return <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
      {pts.length ? "One price logged so far. The line appears once the price moves." : "No sharp prices logged for this game yet."}</div>;
  }
  const P = { l: 36, r: 12, t: 10, b: 24 };
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const all = pts.flatMap((p) => [p.h, p.d, p.a]);
  const lo = Math.max(0, Math.floor((Math.min(...all) - 0.03) * 20) / 20), hi = Math.min(1, Math.ceil((Math.max(...all) + 0.03) * 20) / 20);
  const x = (t: number) => P.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const path = (k: "h" | "d" | "a") => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}`).join(" ");
  const ticks = [lo, (lo + hi) / 2, hi];
  const last = pts[pts.length - 1], first = pts[0];
  const series = [["h", home, "#14b8a6"], ["d", "Draw", "#94a3b8"], ["a", away, "#f59e0b"]] as const;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[640px]" role="img" aria-label={`Pinnacle win chances over time: ${home} ${Math.round(first.h * 100)}% to ${Math.round(last.h * 100)}%, ${away} ${Math.round(first.a * 100)}% to ${Math.round(last.a * 100)}%`}>
        {ticks.map((v) => <g key={v}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#1f2a44" /><text x={P.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{Math.round(v * 100)}%</text></g>)}
        <text x={P.l} y={H - 6} fontSize="10" fill="#94a3b8">{etDate(new Date(t0))} {etTime(new Date(t0))}</text>
        <text x={W - P.r} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="end">{etDate(new Date(t1))} {etTime(new Date(t1))}</text>
        {series.map(([k, , c]) => <path key={k} d={path(k)} fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round" />)}
        {series.map(([k, , c]) => <circle key={k} cx={x(last.t)} cy={y(last[k])} r="4" fill={c} stroke="#111a2e" strokeWidth="2" />)}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted tnum">
        {series.map(([k, n, c]) => (
          <span key={k} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: c }} aria-hidden />{n} {Math.round(first[k] * 100)}% → <b className="text-ink">{Math.round(last[k] * 100)}%</b></span>
        ))}
      </div>
    </div>
  );
}
