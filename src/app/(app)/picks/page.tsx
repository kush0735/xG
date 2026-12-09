import Link from "next/link";
import { Suspense } from "react";
import { matchHref } from "@/components/GameCard";
import { Card, Empty, Loading, MobileRow, Page, PageHead, Pill, Table, Tier, tierKey } from "@/components/ui";
import { openProjections } from "@/lib/data";
import { etWhen, pct, score } from "@/lib/fmt";

type SP = Promise<{ tier?: string }>;
const TIERS = [["all", "All tiers"], ["STRONG", "STRONG"], ["LEAN", "LEAN"], ["NO CLEAR", "No clear winner"]] as const;
const RANK: Record<string, number> = { STRONG: 0, LEAN: 1, "NO CLEAR": 2 };

export default function PicksPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<Loading />}><Picks searchParams={searchParams} /></Suspense>;
}

async function Picks({ searchParams }: { searchParams: SP }) {
  const { tier = "all" } = await searchParams;
  const rows = (await openProjections())
    .filter((g) => tier === "all" || tierKey(g.tier) === tier)
    .sort((a, b) => RANK[tierKey(a.tier)] - RANK[tierKey(b.tier)] || a.kickoff.localeCompare(b.kickoff));
  return (
    <Page>
      <PageHead title="Picks" sub="Every call the model makes for the games on the board. Projections only, no stakes." />
      <div className="flex flex-wrap gap-2">
        {TIERS.map(([k, l]) => <Pill key={k} href={k === "all" ? "/picks" : `/picks?tier=${encodeURIComponent(k)}`} on={tier === k}>{l}</Pill>)}
      </div>
      {rows.length ? (
        <Card pad="p-0" className="overflow-hidden">
          <Table cards={rows.map((g) => (
              <Link key={g.game_id} href={matchHref(g.game_id)} className="block">
                <MobileRow title={`${g.home} – ${g.away}`} right={<Tier t={g.tier} />} lines={[
                  `${etWhen(g.kickoff)} · ${g.lg} · projected ${score(g.score)}`,
                  <span key="c" className="font-semibold text-ink">{tierKey(g.tier) === "NO CLEAR" ? g.winner_call.replace("No clear winner · ", "") : `${g.winner_call} · ${pct(g.win_p)}`}</span>,
                  [g.ah_call && `${g.ah_call} · ${pct(g.ah_p)}`, g.tot_call && `${g.tot_call} · ${pct(g.tot_p)}`].filter(Boolean).join("   ·   ") || "Lines not posted yet",
                ]} />
              </Link>
            ))}
            head={["Kickoff", "Lg", "Game", "Tier", "Winner call", "Spread (projection)", "Total", "Score"]}
            rows={rows.map((g) => [
              etWhen(g.kickoff), g.lg,
              <Link key="g" href={matchHref(g.game_id)} className="font-semibold text-ink hover:text-acc">{g.home} – {g.away}</Link>,
              <Tier key="t" t={g.tier} />,
              tierKey(g.tier) === "NO CLEAR" ? g.winner_call.replace("No clear winner · ", "") : `${g.winner_call} · ${pct(g.win_p)}`,
              g.ah_call ? `${g.ah_call} · ${pct(g.ah_p)}` : "—",
              g.tot_call ? `${g.tot_call} · ${pct(g.tot_p)}` : "—",
              score(g.score),
            ])} />
        </Card>
      ) : <Empty>No picks in this filter.</Empty>}
      <p className="text-xs text-dim">Sorted by confidence, then kickoff. Each call locks at kickoff and is graded automatically.</p>
    </Page>
  );
}
