/** Small multi-series line chart (server-rendered SVG). Two drawings keep axis text readable on phones. */
export type Series = { name: string; color: string; points: { x: number; y: number }[] };

export function LineChart(props: { series: Series[]; fmtY: (v: number) => string; fmtX: (v: number) => string; label: string; invert?: boolean; yMin?: number; yMax?: number }) {
  return (
    <>
      <div className="sm:hidden"><Draw {...props} W={340} H={180} /></div>
      <div className="hidden sm:block"><Draw {...props} W={620} H={210} /></div>
    </>
  );
}

function Draw({ series, fmtY, fmtX, label, invert, yMin, yMax, W, H }: Parameters<typeof LineChart>[0] & { W: number; H: number }) {
  const pts = series.flatMap((s) => s.points);
  if (pts.length < 2) return null;
  const P = { l: 40, r: 14, t: 10, b: 24 };
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let lo = yMin ?? Math.min(...ys), hi = yMax ?? Math.max(...ys);
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.08; if (yMin == null) lo -= pad; if (yMax == null) hi += pad;
  const x = (v: number) => P.l + ((v - x0) / Math.max(1e-9, x1 - x0)) * (W - P.l - P.r);
  const yf = (v: number) => (invert ? (v - lo) / (hi - lo) : 1 - (v - lo) / (hi - lo));
  const y = (v: number) => P.t + yf(v) * (H - P.t - P.b);
  const ticks = [lo, (lo + hi) / 2, hi];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
      {ticks.map((v, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#1f2a44" /><text x={P.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{fmtY(v)}</text></g>)}
      <text x={P.l} y={H - 6} fontSize="10" fill="#94a3b8">{fmtX(x0)}</text>
      <text x={W - P.r} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="end">{fmtX(x1)}</text>
      {series.map((s) => s.points.length > 1 && (
        <path key={s.name} d={s.points.map((p, i) => `${i ? "L" : "M"}${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
      ))}
      {series.map((s) => { const p = s.points[s.points.length - 1]; return p && <circle key={s.name} cx={x(p.x)} cy={y(p.y)} r="4" fill={s.color} stroke="#111a2e" strokeWidth="2" />; })}
    </svg>
  );
}

export function Legend({ items }: { items: { name: string; color: string; value?: string }[] }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted tnum">
      {items.map((i) => <span key={i.name} className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: i.color }} />{i.name}{i.value && <b className="text-ink">{i.value}</b>}</span>)}
    </div>
  );
}
