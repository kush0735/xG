import Link from "next/link";
import { Suspense } from "react";
import { matchHref } from "@/components/GameCard";
import { Card, Chip, Empty, H2, Loading, MobileRow, Page, PageHead, Stat, Table } from "@/components/ui";
import { db, type ValueBet } from "@/lib/data";
import { etDate, etWhen, pct } from "@/lib/fmt";

export default function ValuePage() {
  return <Suspense fallback={<Loading />}><Value /></Suspense>;
}

const ev = (b: ValueBet) => (b.ev != null ? `${(b.ev * 100).toFixed(1)}%` : "—");

async function Value() {
  const s = await db();
  const { data } = await s.from("value_bets").select("*").eq("market", "Team total").order("kickoff", { ascending: false }).limit(300);
  const all = (data ?? []) as ValueBet[];
  const open = all.filter((b) => b.status !== "GRADED").sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const graded = all.filter((b) => b.status === "GRADED");
  const w = graded.filter((b) => b.result === "WIN").length, l = graded.filter((b) => b.result === "LOSS").length;
  const clearing = open.filter((b) => (b.ev ?? -1) >= 0.03).length;
  return (
    <Page>
      <PageHead title="Value" sub="Team goal totals where your books are off the model's fair price." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Open team totals" value={open.length} sub={`${open.filter((b) => b.book_am).length} priced at your books`} tone="text-away" />
        <Stat label="Clearing EV ≥ 3%" value={clearing} sub="flagged the moment a price beats fair" tone="text-lean" />
        <Stat label="Graded" value={`${w} – ${l}`} sub="team totals, all time" tone="text-good" />
      </div>
      <Card>
        <H2 sub="next games">Open</H2>
        {open.length ? (
          <Table cards={open.map((b) => (
              <MobileRow key={b.key} title={b.pick} right={(b.ev ?? -1) >= 0.03 ? <Chip kind="BET">VALUE</Chip> : <Chip>OPEN</Chip>} lines={[
                `${b.home} – ${b.away} · ${etWhen(b.kickoff)}`,
                `Proj ${b.proj} · model ${pct(b.p)} · fair ${b.fair} · ${b.book_am ? `${b.book_am} ${b.book} · EV ${ev(b)}` : "no price at your books yet"}`,
              ]} />
            ))}
            head={["Kickoff", "Lg", "Game", "Pick", "Proj goals", "Model", "Fair", "Best price", "EV", ""]} align={["l", "l", "l", "l", "r", "r", "r", "r", "r", "l"]}
            rows={open.map((b) => [etWhen(b.kickoff), b.lg, <Link key="g" href={matchHref(b.game_id)} className="text-ink hover:text-acc">{b.home} – {b.away}</Link>,
              <b key="p">{b.pick}</b>, b.proj, pct(b.p), b.fair, b.book_am ? `${b.book_am} ${b.book}` : "—",
              <span key="e" className={(b.ev ?? -1) >= 0.03 ? "font-bold text-good" : ""}>{ev(b)}</span>,
              (b.ev ?? -1) >= 0.03 ? <Chip key="c" kind="BET">VALUE</Chip> : <Chip key="c">OPEN</Chip>])} />
        ) : <Empty>No open team totals.</Empty>}
      </Card>
      <Card>
        <H2>Graded</H2>
        {graded.length ? (
          <Table cards={graded.map((b) => (
              <MobileRow key={b.key} title={b.pick} right={<Chip>{b.result}</Chip>} lines={[
                `${b.home} – ${b.away} · ${etDate(b.kickoff)}`, `Proj ${b.proj} · actual ${b.actual ?? "—"} · model ${pct(b.p)} · ${b.book_am ? `${b.book_am} ${b.book}` : "no price"}`,
              ]} />
            ))}
            head={["Date", "Game", "Pick", "Proj", "Model", "Fair", "Price", "Actual", "Result"]} align={["l", "l", "l", "r", "r", "r", "r", "r", "l"]}
            rows={graded.map((b) => [etDate(b.kickoff), `${b.home} – ${b.away}`, b.pick, b.proj, pct(b.p), b.fair, b.book_am ? `${b.book_am} ${b.book}` : "—", b.actual ?? "—", <Chip key="r">{b.result}</Chip>])} />
        ) : <Empty>Nothing graded yet.</Empty>}
      </Card>
      <p className="text-xs text-dim">Team goal totals on half lines. A pick is flagged when your best book price beats the model&apos;s fair price by 3% EV or more. Corners are hidden.</p>
    </Page>
  );
}
