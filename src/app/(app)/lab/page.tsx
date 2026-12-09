import { Suspense } from "react";
import { RunButtons } from "@/components/RunButtons";
import { Card, Chip, Empty, H2, Loading, Page, PageHead, Table } from "@/components/ui";
import { db, gradedProjections, type Run } from "@/lib/data";
import { etWhen } from "@/lib/fmt";

export default function LabPage() {
  return <Suspense fallback={<Loading />}><Lab /></Suspense>;
}

function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  return <div>{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-3 border-b border-row py-2.5 text-sm"><span className="text-muted">{a}</span><span className="text-right font-semibold">{b}</span></div>)}</div>;
}

async function Lab() {
  const s = await db();
  const [{ data: runs }, graded, { data: set }] = await Promise.all([
    s.from("runs").select("*").order("started_at", { ascending: false }).limit(12),
    gradedProjections(),
    s.from("settings").select("key,value"),
  ]);
  const cfg = (k: string, d: number) => { const v = Number((set ?? []).find((r) => r.key === k)?.value); return Number.isFinite(v) && v !== 0 ? v : d; };
  const P = (v: number) => `${Math.round(v * 100)}%`;
  const wm = cfg("w_model", 0.2);
  const R = (runs ?? []) as Run[];
  const last = R[0];
  const ml = last?.messages?.["ML model"];
  // calibration: predicted probability of every outcome vs how often it happened
  const pts: { p: number; hit: number }[] = [];
  for (const g of graded) {
    if (!g.result) continue;
    pts.push({ p: g.ph, hit: g.result === "H" ? 1 : 0 }, { p: g.pd, hit: g.result === "D" ? 1 : 0 }, { p: g.pa, hit: g.result === "A" ? 1 : 0 });
  }
  const buckets = Array.from({ length: 10 }, (_, i) => {
    const b = pts.filter((x) => x.p >= i / 10 && x.p < (i + 1) / 10);
    return { lo: i * 10, n: b.length, pred: b.reduce((a, x) => a + x.p, 0) / (b.length || 1), act: b.reduce((a, x) => a + x.hit, 0) / (b.length || 1) };
  }).filter((b) => b.n > 0);
  const enough = graded.length >= 50;

  return (
    <Page>
      <PageHead title="Model lab" sub="How the model is set, how it runs, and how well it is calibrated." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <H2>How the model is set</H2>
          <KV rows={[["Blend for bets", `Model ${P(wm)} · Pinnacle ${P(1 - wm)}`], ["STRONG tier", `winner ≥ ${P(cfg("strong_win", 0.6))}`],
            ["LEAN tier", `≥ ${P(cfg("lean_win", 0.47))} and ${P(cfg("lean_gap", 0.08))} clear`], ["BET / LEAN at EV", `${P(cfg("bet_ev", 0.03))} / ${P(cfg("lean_ev", 0.02))}`],
            ["Team totals at EV", `≥ ${P(cfg("tt_min_ev", 0.03))}`], ["Spreads and totals", "half lines only"],
            ["Goals model", `ML (gradient boosting) → Dixon-Coles, rho ${cfg("rho", -0.08)}`]]} />
          {ml && <p className="mt-3 text-xs text-muted">Last training: {ml}</p>}
        </Card>
        <Card>
          <H2>Schedule</H2>
          <KV rows={[["Live runs", "every 20 minutes"], ["Retrain", "Sundays 1:00 PM ET"], ["Started by", "Supabase scheduler → GitHub Actions"],
            ["Last run", last ? `${etWhen(last.started_at)} · ${last.status}` : "—"]]} />
          <RunButtons />
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <H2 sub="predicted vs actual, by 10% bucket">Calibration</H2>
          {!enough && <p className="mb-3 text-xs text-away">Only {graded.length} graded games so far. Read this once there are 50 or more.</p>}
          {buckets.length ? (
            <Table head={["Predicted", "Outcomes", "Avg predicted", "Happened"]} align={["l", "r", "r", "r"]}
              rows={buckets.map((b) => [`${b.lo}–${b.lo + 10}%`, b.n, `${Math.round(b.pred * 100)}%`,
                <span key="a" className={Math.abs(b.act - b.pred) > 0.15 && enough ? "text-away" : ""}>{Math.round(b.act * 100)}%</span>])} />
          ) : <Empty>No graded games yet.</Empty>}
        </Card>
        <Card>
          <H2>Recent runs</H2>
          <Table head={["Started", "Status", "Games", "Took", "How"]} align={["l", "l", "r", "r", "l"]}
            rows={R.map((r) => [etWhen(r.started_at), <Chip key="s" kind={r.status === "ok" ? "WIN" : "LOSS"}>{r.status.toUpperCase()}</Chip>, r.n_games ?? "—",
              r.seconds != null ? `${Math.round(r.seconds)} s` : "—", r.trigger === "workflow_dispatch" ? "scheduler / button" : (r.trigger ?? "—")])} />
          {last?.messages && (
            <details className="mt-3 text-xs text-muted">
              <summary className="cursor-pointer text-acc">Last run log</summary>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {Object.entries(last.messages).map(([k, v]) => [<dt key={k} className="font-semibold text-ink">{k}</dt>, <dd key={`${k}v`} className="break-words">{String(v)}</dd>])}
              </dl>
            </details>
          )}
        </Card>
      </div>
    </Page>
  );
}
