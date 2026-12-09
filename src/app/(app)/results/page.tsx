import Link from "next/link";
import { Suspense } from "react";
import { matchHref } from "@/components/GameCard";
import { Card, Chip, Empty, Loading, MobileRow, Page, PageHead, Pill, Stat, Table, Tier, tierKey } from "@/components/ui";
import { gradedProjections, LEAGUES } from "@/lib/data";
import { etDate } from "@/lib/fmt";

type SP = Promise<{ range?: string; lg?: string }>;
const RANGES = [["7", "Last 7 days"], ["30", "30 days"], ["all", "Season"]] as const;

export default function ResultsPage({ searchParams }: { searchParams: SP }) {
  return <Suspense fallback={<Loading />}><Results searchParams={searchParams} /></Suspense>;
}

const winnerText = (g: { winner_short: string | null; winner_call: string }) =>
  (g.winner_short === "No clear winner" ? g.winner_call.replace("No clear winner · ", "").replace(/ \d+%$/, "") : g.winner_short) ?? "";

function tally(xs: (string | null)[]) {
  const c = (k: string) => xs.filter((x) => x === k).length;
  return { w: c("WIN"), l: c("LOSS"), hw: c("HALF WIN"), hl: c("HALF LOSS"), p: c("PUSH") };
}

async function Results({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const range = sp.range === "30" || sp.range === "all" ? sp.range : "7";
  const lg = LEAGUES.includes(sp.lg as never) ? sp.lg : undefined;
  const all = await gradedProjections();
  const cutoff = range === "all" ? 0 : Date.now() - Number(range) * 86400000;
  const rows = all.filter((g) => new Date(g.kickoff).getTime() >= cutoff && (!lg || g.lg === lg));
  const q = (p: Record<string, string | undefined>) => {
    const s = new URLSearchParams(Object.entries({ range, lg, ...p }).filter(([, v]) => v) as [string, string][]).toString();
    return `/results${s ? `?${s}` : ""}`;
  };
  const ok = rows.filter((g) => g.winner_ok === 1).length;
  const byTier = (t: string) => { const r = rows.filter((g) => tierKey(g.tier) === t); return `${r.filter((g) => g.winner_ok === 1).length}/${r.length}`; };
  const ah = tally(rows.map((g) => g.ah_result)), tot = tally(rows.map((g) => g.tot_result));
  const ll = rows.filter((g) => g.model_ll != null && g.market_ll != null);
  const mll = ll.reduce((a, g) => a + g.model_ll!, 0) / (ll.length || 1);
  const kll = ll.reduce((a, g) => a + g.market_ll!, 0) / (ll.length || 1);
  // closing line: did the sharp market move toward the side the model liked most after the call was logged?
  const cl = rows.filter((g) => g.cl_ph != null && g.mk_ph != null).map((g) => {
    const m = [g.ph - (g.mk_ph ?? 0), g.pd - (g.mk_pd ?? 0), g.pa - (g.mk_pa ?? 0)];
    const side = m.indexOf(Math.max(...m));   // where the model was furthest above the market
    const open = [g.mk_ph!, g.mk_pd!, g.mk_pa!][side], close = [g.cl_ph!, g.cl_pd!, g.cl_pa!][side];
    return close - open;
  });
  const toward = cl.filter((d) => d > 0.0025).length;
  const avgMove = cl.reduce((a, d) => a + d, 0) / (cl.length || 1);
  const rec = (t: ReturnType<typeof tally>, what: string) => {
    const extra = [t.hw && `${t.hw} half win`, t.hl && `${t.hl} half loss`, t.p && `${t.p} push`].filter(Boolean).join(" · ");
    const n = t.w + t.l;
    return `${n ? Math.round((t.w / n) * 100) : 0}% ${what}${extra ? ` · ${extra}` : ""}`;
  };

  return (
    <Page>
      <PageHead title="Results" sub="How the Python model's calls have graded." />
      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map(([k, l]) => <Pill key={k} href={q({ range: k })} on={range === k}>{l}</Pill>)}
        <span className="w-3" />
        <Pill href={q({ lg: undefined })} on={!lg}>All leagues</Pill>
        {LEAGUES.map((l) => <Pill key={l} href={q({ lg: l })} on={lg === l}>{l}</Pill>)}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Winner calls" value={`${ok} / ${rows.length}`} sub={`${rows.length ? Math.round((ok / rows.length) * 100) : 0}% · STRONG ${byTier("STRONG")} · LEAN ${byTier("LEAN")}`} tone="text-good" />
        <Stat label="Spread" value={`${ah.w} – ${ah.l}`} sub={rec(ah, "of spread calls won")} />
        <Stat label="Total" value={`${tot.w} – ${tot.l}`} sub={rec(tot, "of total calls won")} />
        <Stat label="Log loss" value={ll.length ? mll.toFixed(3) : "—"} sub={ll.length ? `market ${kll.toFixed(3)} · model ${mll <= kll ? "ahead" : "behind"} by ${Math.abs(kll - mll).toFixed(3)}` : "lower is better"} tone="text-acc" />
        <Stat label="Beat the close" value={cl.length ? `${toward} / ${cl.length}` : "—"}
          sub={cl.length ? `market moved toward the model · avg ${avgMove >= 0 ? "+" : ""}${(avgMove * 100).toFixed(1)} pts` : "fills in as games close with odds history"} tone="text-lean" />
      </div>
      {rows.length ? (
        <Card pad="p-0" className="overflow-hidden">
          <Table cards={rows.map((g) => (
              <Link key={g.game_id} href={matchHref(g.game_id)} className="block">
                <MobileRow title={<>{g.home} {g.hg} – {g.ag} {g.away}</>} right={<Tier t={g.tier} />} lines={[
                  `${etDate(g.kickoff)} · ${g.lg}`,
                  <span key="w" className={g.winner_ok ? "text-good" : "text-bad"}>Winner {g.winner_ok ? "✓" : "✗"} · {winnerText(g)}</span>,
                  <span key="s" className="flex flex-wrap items-center gap-1.5">{g.ah_call} {g.ah_result && <Chip>{g.ah_result}</Chip>} · {g.tot_call} {g.tot_result && <Chip>{g.tot_result}</Chip>}</span>,
                ]} />
              </Link>
            ))}
            head={["Date", "Lg", "Final", "Tier", "Winner", "Spread", "", "Total", "", "Log loss model / mkt"]}
            rows={rows.map((g) => [etDate(g.kickoff), g.lg,
              <Link key="f" href={matchHref(g.game_id)} className="font-semibold text-ink hover:text-acc">{g.home} {g.hg} – {g.ag} {g.away}</Link>,
              <Tier key="t" t={g.tier} />,
              <span key="w" className={g.winner_ok ? "text-good" : "text-bad"}>{winnerText(g)} {g.winner_ok ? "✓" : "✗"}</span>,
              g.ah_call ?? "—", g.ah_result ? <Chip key="a">{g.ah_result}</Chip> : "", g.tot_call ?? "—", g.tot_result ? <Chip key="o">{g.tot_result}</Chip> : "",
              g.model_ll != null ? `${g.model_ll.toFixed(3)} / ${g.market_ll?.toFixed(3) ?? "—"}` : "—"])} />
        </Card>
      ) : <Empty>No graded games in this range.</Empty>}
      <p className="text-xs text-dim">Python model only. Games logged before the half-line switch show quarter lines. Log loss: lower is better.</p>
    </Page>
  );
}
