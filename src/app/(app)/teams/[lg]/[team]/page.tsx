import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { matchHref } from "@/components/GameCard";
import { Legend, LineChart } from "@/components/LineChart";
import { Card, Chip, Empty, H2, Loading, MobileRow, Page, Stat, Table, Tier } from "@/components/ui";
import { db, LEAGUE_NAME, type Projection } from "@/lib/data";
import { etDate, etWhen, ordinal, pct, score } from "@/lib/fmt";

type P = Promise<{ lg: string; team: string }>;
type Rating = { day: string; net: number | null; strength_rank: number | null; table_pos: number | null; perf_rank: number | null; perf_net: number | null; skills: Record<string, number> | null };

const SKILLS: [string, string][] = [["xgf", "Attack (chance quality)"], ["sh", "Shot volume"], ["acc", "Shooting accuracy"], ["fin", "Finishing"],
  ["xga", "Defence (chances allowed)"], ["sha", "Shots allowed"], ["sv", "Goalkeeping"], ["ctl", "Control (shot share)"], ["cor", "Set-piece threat"],
  ["cards", "Discipline"], ["tempo", "Game tempo"]];

export default function TeamPage({ params }: { params: P }) {
  return <Suspense fallback={<Loading />}><Team params={params} /></Suspense>;
}

async function Team({ params }: { params: P }) {
  const { lg, team: raw } = await params;
  const team = decodeURIComponent(raw);
  const s = await db();
  const [{ data: row }, { data: rat }, { data: games }] = await Promise.all([
    s.from("league_tables").select("*").eq("lg", lg).eq("team", team).maybeSingle(),
    s.from("team_ratings").select("day,net,strength_rank,table_pos,perf_rank,perf_net,skills").eq("lg", lg).eq("team", team).order("day").limit(400),
    s.from("projections").select("*").eq("lg", lg).or(`home.eq."${team.replace(/"/g, "")}",away.eq."${team.replace(/"/g, "")}"`).order("kickoff", { ascending: false }).limit(60),
  ]);
  if (!row && !(games ?? []).length) notFound();
  const R = (rat ?? []) as Rating[];
  const last = R[R.length - 1];
  const G = (games ?? []) as Projection[];
  const up = G.filter((g) => g.status !== "GRADED").reverse();
  const done = G.filter((g) => g.status === "GRADED");
  const day = (d: string) => new Date(`${d}T12:00:00Z`).getTime();

  return (
    <Page>
      <Link href={`/teams?lg=${lg}`} className="text-[13px] text-acc">← {LEAGUE_NAME[lg] ?? lg} table</Link>
      <div>
        <h1 className="text-[28px] font-bold tracking-tight sm:text-[32px]">{team}</h1>
        <p className="mt-1 text-muted">{LEAGUE_NAME[lg] ?? lg}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Table" value={row ? ordinal(row.pos) : "—"} sub={row ? `${row.pts} pts · ${row.w}-${row.d}-${row.l} · GD ${row.gd > 0 ? "+" : ""}${row.gd}` : ""} />
        <Stat label="Market rank" value={last?.strength_rank ? ordinal(last.strength_rank) : row?.strength_rank ? ordinal(row.strength_rank) : "—"}
          sub={last?.net != null ? `from closing lines · net ${last.net >= 0 ? "+" : ""}${last.net.toFixed(2)} goals/game` : "from closing lines"} tone="text-acc" />
        <Stat label="xG rank" value={last?.perf_rank ? ordinal(last.perf_rank) : "—"}
          sub={last?.perf_net != null ? `from chance quality · net ${last.perf_net >= 0 ? "+" : ""}${last.perf_net.toFixed(2)} goals/game` : "from chance quality"} tone="text-lean" />
        <Stat label="Goals" value={row ? `${row.gf} – ${row.ga}` : "—"} sub={row ? `${(row.gf / Math.max(1, row.p)).toFixed(2)} for · ${(row.ga / Math.max(1, row.p)).toFixed(2)} against per game` : ""} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <H2 sub="1 = best">Rank over time</H2>
          {R.length >= 2 ? (
            <>
              <LineChart invert yMin={1} label={`${team} model strength rank and table position over time`} fmtY={(v) => `${Math.round(v)}`} fmtX={(v) => etDate(new Date(v))}
                series={[
                  { name: "Market", color: "#22d3ee", points: R.filter((r) => r.strength_rank).map((r) => ({ x: day(r.day), y: r.strength_rank! })) },
                  { name: "xG", color: "#a78bfa", points: R.filter((r) => r.perf_rank).map((r) => ({ x: day(r.day), y: r.perf_rank! })) },
                  { name: "Table", color: "#f59e0b", points: R.filter((r) => r.table_pos).map((r) => ({ x: day(r.day), y: r.table_pos! })) },
                ]} />
              <Legend items={[{ name: "Market ", color: "#22d3ee", value: last?.strength_rank ? ordinal(last.strength_rank) : "" },
                { name: "xG ", color: "#a78bfa", value: last?.perf_rank ? ordinal(last.perf_rank) : "" }, { name: "Table ", color: "#f59e0b", value: last?.table_pos ? ordinal(last.table_pos) : "" }]} />
              {last?.strength_rank && last?.perf_rank && Math.abs(last.strength_rank - last.perf_rank) >= 4 && (
                <p className="mt-2 text-xs text-away">The market rates {team} {Math.abs(last.strength_rank - last.perf_rank)} places {last.strength_rank < last.perf_rank ? "higher" : "lower"} than their chances created and allowed do. One of them is wrong.</p>
              )}
            </>
          ) : <Empty>The trend builds from today: one point a day.</Empty>}
        </Card>
        <Card>
          <H2 sub="league percentile, 100 = best">Skills</H2>
          {last?.skills && Object.keys(last.skills).length ? SKILLS.filter(([k]) => last.skills![k] != null).map(([k, l]) => {
            const n = last.skills![k];
            return (
              <div key={k} className="grid grid-cols-[minmax(0,150px)_1fr_28px] items-center gap-3 py-1.5 text-[13px]">
                <span className="truncate text-muted">{l}</span>
                <div className="h-1.5 rounded bg-[#1a2540]"><div className={`h-1.5 rounded ${n >= 60 ? "bg-good" : n < 35 ? "bg-bad" : "bg-slate-400"}`} style={{ width: `${n}%` }} /></div>
                <b className="text-right tnum">{n}</b>
              </div>
            );
          }) : <Empty>Skills fill in on the next model run.</Empty>}
        </Card>
      </div>
      <Card>
        <H2>Upcoming</H2>
        {up.length ? (
          <Table cards={up.map((g) => (
            <Link key={g.game_id} href={matchHref(g.game_id)} className="block"><MobileRow title={`${g.home} – ${g.away}`} right={<Tier t={g.tier} />}
              lines={[etWhen(g.kickoff), `${g.winner_call.replace("No clear winner · ", "")} · projected ${score(g.score)}`]} /></Link>
          ))} head={["Kickoff", "Game", "Tier", "Call", "H / D / A", "Score"]}
            rows={up.map((g) => [etWhen(g.kickoff), <Link key="g" href={matchHref(g.game_id)} className="font-semibold text-ink hover:text-acc">{g.home} – {g.away}</Link>,
              <Tier key="t" t={g.tier} />, g.winner_call.replace("No clear winner · ", ""), `${pct(g.ph)} / ${pct(g.pd)} / ${pct(g.pa)}`, score(g.score)])} />
        ) : <Empty>No games on the board for {team}.</Empty>}
      </Card>
      <Card>
        <H2>Graded calls</H2>
        {done.length ? (
          <Table cards={done.map((g) => (
            <Link key={g.game_id} href={matchHref(g.game_id)} className="block"><MobileRow title={`${g.home} ${g.hg} – ${g.ag} ${g.away}`} right={<Chip kind={g.winner_ok ? "WIN" : "LOSS"}>{g.winner_ok ? "✓" : "✗"}</Chip>}
              lines={[etDate(g.kickoff), g.winner_call.replace("No clear winner · ", "")]} /></Link>
          ))} head={["Date", "Final", "Tier", "Call", "Winner", "Spread", "Total"]}
            rows={done.map((g) => [etDate(g.kickoff), <Link key="f" href={matchHref(g.game_id)} className="font-semibold text-ink hover:text-acc">{g.home} {g.hg} – {g.ag} {g.away}</Link>,
              <Tier key="t" t={g.tier} />, g.winner_call.replace("No clear winner · ", ""), <Chip key="w" kind={g.winner_ok ? "WIN" : "LOSS"}>{g.winner_ok ? "RIGHT" : "WRONG"}</Chip>,
              g.ah_result ? <Chip key="a">{g.ah_result}</Chip> : "—", g.tot_result ? <Chip key="o">{g.tot_result}</Chip> : "—"])} />
        ) : <Empty>No graded games yet.</Empty>}
      </Card>
    </Page>
  );
}
