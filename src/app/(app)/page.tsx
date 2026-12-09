import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { GameCard } from "@/components/GameCard";
import { Empty, Loading, Page, PageHead, Pill, Stat, tierKey } from "@/components/ui";
import { bestPicks, db, LEAGUES, openProjections, priceMoves } from "@/lib/data";
import { etDay } from "@/lib/fmt";

type SP = Promise<{ tab?: string; lg?: string; strong?: string; sort?: string }>;
const SORTS = [["kickoff", "Kickoff"], ["confidence", "Confidence"], ["move", "Price move"]] as const;

export default function BoardPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<Loading />}><Board searchParams={searchParams} /></Suspense>;
}

async function Board({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const all = await openProjections();
  const [best, moves, vb] = await Promise.all([
    bestPicks(all.map((g) => g.game_id)),
    priceMoves(all.map((g) => g.game_id)),
    (await db()).from("value_bets").select("ev").eq("status", "OPEN").eq("market", "Team total").gte("ev", 0.03),
  ]);
  await io();   // fresh clock per request
  const nowMs = Date.now();
  const today = etDay(new Date(nowMs));
  const todays = all.filter((g) => etDay(g.kickoff) <= today);
  const ups = all.filter((g) => etDay(g.kickoff) > today);
  const tab = sp.tab === "up" || sp.tab === "today" ? sp.tab : todays.length ? "today" : "up";
  const lg = LEAGUES.includes(sp.lg as never) ? sp.lg : undefined;
  const strong = sp.strong === "1";
  const sort = SORTS.some(([k]) => k === sp.sort) ? sp.sort! : "kickoff";
  const top = (g: (typeof all)[number]) => Math.max(g.ph, g.pd, g.pa);
  const mv = (id: string) => (moves[id] ? Math.abs(moves[id].to - moves[id].from) : 0);
  const shown = (tab === "today" ? todays : ups).filter((g) => (!lg || g.lg === lg) && (!strong || tierKey(g.tier) !== "NO CLEAR"))
    .sort((a, b) => sort === "confidence" ? top(b) - top(a) : sort === "move" ? mv(b.game_id) - mv(a.game_id) || a.kickoff.localeCompare(b.kickoff) : a.kickoff.localeCompare(b.kickoff));

  const q = (p: Record<string, string | undefined>) => {
    const m = { tab, lg, strong: strong ? "1" : undefined, sort: sort === "kickoff" ? undefined : sort, ...p };
    const s = new URLSearchParams(Object.entries(m).filter(([, v]) => v) as [string, string][]).toString();
    return s ? `/?${s}` : "/";
  };
  const nBest = Object.values(best).length;
  const confident = all.filter((g) => tierKey(g.tier) !== "NO CLEAR").length;
  const moved = Object.values(moves).filter((m) => Math.abs(m.to - m.from) >= 0.03).length;
  const tabCls = (on: boolean) => `rounded-lg px-4 py-2 text-sm ${on ? "bg-acc font-bold text-bg" : "border border-line bg-panel text-slate-300"}`;

  return (
    <Page>
      <PageHead title="Board" sub="Every game the model projects. Tap a game for the full match page."
        right={
          <div role="tablist" className="flex gap-1.5">
            <Link role="tab" aria-selected={tab === "today"} href={q({ tab: "today" })} scroll={false} className={tabCls(tab === "today")}>Today · {todays.length}</Link>
            <Link role="tab" aria-selected={tab === "up"} href={q({ tab: "up" })} scroll={false} className={tabCls(tab === "up")}>Upcoming · {ups.length}</Link>
          </div>
        } />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Games on the board" value={all.length} sub={`${todays.length} today · ${ups.length} upcoming`} />
        <Stat label="Best bets" value={nBest} sub={nBest ? "BET or LEAN at your books" : "nothing clears the EV bar yet"} tone="text-lean" />
        <Stat label="Confident calls" value={confident} sub="STRONG or LEAN winner" tone="text-good" />
        <Stat label="Value team totals" value={vb.data?.length ?? 0} sub="EV ≥ 3% at your books" tone="text-away" />
      </div>
      <div className="flex flex-wrap items-center gap-2 overflow-x-auto">
        <Pill href={q({ lg: undefined })} on={!lg}>All leagues</Pill>
        {LEAGUES.map((l) => <Pill key={l} href={q({ lg: l })} on={lg === l}>{l}</Pill>)}
        <span className="ml-auto"><Pill href={q({ strong: strong ? undefined : "1" })} on={strong}>STRONG + LEAN only{strong ? " ✓" : ""}</Pill></span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>Sort by</span>
        {SORTS.map(([k, l]) => <Pill key={k} href={q({ sort: k === "kickoff" ? undefined : k })} on={sort === k}>{l}</Pill>)}
      </div>
      {shown.length ? (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr))]">
          {shown.map((g) => <GameCard key={g.game_id} g={g} best={best[g.game_id]} move={moves[g.game_id]} now={nowMs} />)}
        </div>
      ) : (
        <Empty>{tab === "today" ? "No games today." : "No upcoming games."}{lg || strong ? " Try clearing the filters." : ""}</Empty>
      )}
      <p className="text-xs text-dim">{moved ? `${moved} game${moved > 1 ? "s" : ""} with a Pinnacle move of 3+ points since first logged. ` : ""}Winner tiers: STRONG ≥ 60%; LEAN ≥ 47% and 8% clear of the next result; otherwise no clear winner, shown as the double chance. Spreads and totals on half lines.</p>
    </Page>
  );
}
