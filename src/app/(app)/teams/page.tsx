import Link from "next/link";
import { Suspense } from "react";
import { teamHref } from "@/components/GameCard";
import { Card, Chip, Empty, Loading, Page, PageHead, Pill, Table } from "@/components/ui";
import { db, LEAGUE_NAME, LEAGUES } from "@/lib/data";

type SP = Promise<{ lg?: string }>;
type Row = { pos: number; team: string; p: number; w: number; d: number; l: number; gf: number; ga: number; gd: number; pts: number; strength_rank: number | null; perf_rank: number | null };

export default function TeamsPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<Loading />}><Teams searchParams={searchParams} /></Suspense>;
}

async function Teams({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const s = await db();
  const { data: lgs } = await s.from("league_tables").select("lg");
  const have = LEAGUES.filter((l) => (lgs ?? []).some((r) => r.lg === l));
  const lg = have.includes(sp.lg as never) ? sp.lg! : have[0];
  const { data } = lg ? await s.from("league_tables").select("*").eq("lg", lg).order("pos") : { data: [] };
  const rows = (data ?? []) as Row[];
  // table vs what the shots say: a team far above its xG rank is getting results it may not keep
  const gap = (r: Row) => {
    if (!r.perf_rank) return <span className="text-dim">—</span>;
    const d = r.pos - r.perf_rank;
    if (d >= 4) return <Chip kind="WIN">Unlucky: xG {d} places higher</Chip>;
    if (d <= -4) return <span className="inline-block whitespace-nowrap rounded-full bg-[#3a2405] px-2.5 py-0.5 text-[11px] font-bold text-away">Lucky: xG {-d} places lower</span>;
    return <span className="text-dim">—</span>;
  };
  return (
    <Page>
      <PageHead title="Teams" sub="League tables beside market and xG strength ranks." />
      <div className="flex flex-wrap gap-2">
        {LEAGUES.map((l) => have.includes(l)
          ? <Pill key={l} href={`/teams?lg=${l}`} on={lg === l}>{l}</Pill>
          : <span key={l} className="rounded-full border border-line px-3.5 py-1.5 text-[13px] text-dim" title="Fills in on the next model run">{l}</span>)}
      </div>
      {rows.length ? (
        <Card pad="p-0" className="overflow-hidden">
          <div className="border-b border-line px-4 py-3 font-semibold">{LEAGUE_NAME[lg] ?? lg}</div>
          <Table head={["Pos", "Team", "P", "W-D-L", "Goals", "GD", "Pts", "Market rank", "xG rank", "Table vs xG"]} align={["l", "l", "r", "r", "r", "r", "r", "r", "r", "l"]}
            rows={rows.map((r) => [r.pos, <Link key="t" href={teamHref(lg, r.team)} className="font-bold text-ink hover:text-acc">{r.team}</Link>, r.p, `${r.w}-${r.d}-${r.l}`, `${r.gf}-${r.ga}`, `${r.gd > 0 ? "+" : ""}${r.gd}`, <b key="p">{r.pts}</b>, r.strength_rank ?? "—", r.perf_rank ?? "—", gap(r)])} />
        </Card>
      ) : <Empty>No tables yet. They fill in on the next model run.</Empty>}
      <p className="text-xs text-dim">Market rank = strength implied by closing betting lines. xG rank = strength from chance quality alone (no market input). &quot;Lucky&quot; or &quot;unlucky&quot; = table position at least 4 places away from the xG rank. Tap a team for its page.</p>
    </Page>
  );
}
