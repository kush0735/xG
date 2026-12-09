import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PriceChart, type OddsRow } from "@/components/PriceChart";
import { Card, Chip, Empty, H2, Loading, Pill, Table, Tier } from "@/components/ui";
import { db, LEAGUE_NAME, type Pick, type Projection, type Slots, type ValueBet } from "@/lib/data";
import { etWhen, num, pct, score } from "@/lib/fmt";

type P = Promise<{ id: string }>;
type SP = Promise<{ form?: string }>;

export default function MatchPage({ params, searchParams }: { params: P; searchParams: SP }) {
  return <Suspense fallback={<Loading />}><Match params={params} searchParams={searchParams} /></Suspense>;
}

const GLANCE = ["Table position", "Strength rank (ratings)", "Form (last 5, newest first)", "Goals last 5 (for – against)",
  "Opponents faced, last 5", "Scored vs expected", "Conceded vs expected"];
const MATCHUP = ["Chance quality (xG)", "Shots / game", "On target / game", "Finishing vs keeper", "Goals / game", "Corners / game"];
const SKILLS = ["Attack (chance quality)", "Shot volume", "Shooting accuracy", "Finishing", "Defence (chances allowed)", "Shots allowed",
  "Goalkeeping (save %)", "Control (shot share)", "Set-piece threat", "Discipline", "Game tempo"];
const SPLITS = ["Games", "Record (W-D-L)", "Points per game", "Goals scored / game", "Goals conceded / game", "Chances created (xG) / game",
  "Chances allowed (xG) / game", "Over 2.5 goals", "Both teams scored", "Clean sheets"];

const TONE: Record<string, string> = {
  g1: "text-good", g2: "text-good font-semibold", b1: "text-bad", b2: "text-bad font-semibold", hard: "text-away", soft: "text-lean",
  aw1: "text-away font-semibold", aw2: "text-away font-bold", hm1: "text-home font-semibold", hm2: "text-home font-bold", home: "text-home", away: "text-away", ev: "text-muted",
};

async function Match({ params, searchParams }: { params: P; searchParams: SP }) {
  const id = decodeURIComponent((await params).id);
  const sp = await searchParams;
  const s = await db();
  const [{ data: g }, { data: ins }, { data: picks }, { data: vbs }, { data: odds }] = await Promise.all([
    s.from("projections").select("*").eq("game_id", id).maybeSingle(),
    s.from("insights").select("data,updated_at").eq("game_id", id).maybeSingle(),
    s.from("picks").select("*").eq("game_id", id).order("ev", { ascending: false }),
    s.from("value_bets").select("*").eq("game_id", id).eq("market", "Team total"),
    s.from("odds").select("book,market,outcome,point,price,pulled_at").eq("game_id", id).order("pulled_at").limit(5000),
  ]);
  if (!g) notFound();
  const p = g as Projection;
  const S = (ins?.data ?? {}) as Slots;
  const v = (k: string) => S[k]?.[0] ?? "";
  const t = (k: string) => TONE[S[k]?.[1] ?? ""] ?? "";
  const has = Object.keys(S).length > 0;
  const formMode = sp.form === "venue" ? "venue" : "overall";
  const H = p.home, A = p.away;
  const graded = p.status === "GRADED";
  const pk = (picks ?? []) as Pick[];
  const bp = pk.find((x) => x.label === "BET" || x.label === "LEAN");

  return (
    <main className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 pt-4 pb-28 sm:px-8 md:pb-12">
      <Link href="/" className="text-[13px] text-acc">← Board</Link>

      <section className="rounded-2xl border border-line bg-gradient-to-b from-[#0f1a30] to-[#0d1628] p-4 sm:p-6">
        <div className="text-center text-xs tracking-[.1em] text-muted">{(LEAGUE_NAME[p.lg] ?? p.lg).toUpperCase()} · {etWhen(p.kickoff).toUpperCase()} ET</div>
        <div className="my-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-4">
          <div className="text-right">
            <div className="text-xl font-bold sm:text-3xl">{H}</div>
            <div className="mt-0.5 hidden text-xs text-muted sm:block">{v("gl.0.h")}{v("gl.2.h") && ` · ${v("gl.2.h").split(" · ")[0]}`}</div>
          </div>
          <div className="px-1 text-center sm:px-3">
            <div className="text-3xl font-bold text-acc tnum sm:text-[40px]">{graded ? `${p.hg} – ${p.ag}` : score(p.score)}</div>
            <div className="text-xs text-muted">{graded ? `projected ${score(p.score)}` : `xG ${num(p.model_lh)} – ${num(p.model_la)}`}</div>
          </div>
          <div>
            <div className="text-xl font-bold sm:text-3xl">{A}</div>
            <div className="mt-0.5 hidden text-xs text-muted sm:block">{v("gl.0.a")}{v("gl.2.a") && ` · ${v("gl.2.a").split(" · ")[0]}`}</div>
          </div>
        </div>
        <ProbBar p={p} />
        <div className="mt-3 flex justify-center"><Tier t={p.tier} /><span className="ml-2 text-sm font-semibold">{p.winner_call.replace("No clear winner · ", "")}</span></div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <Box k="Spread · projection only" v={p.ah_call ? `${p.ah_call} · ${pct(p.ah_p)}` : "Lines not posted yet"} r={graded ? p.ah_result : null} />
          <Box k="Total" v={p.tot_call ? `${p.tot_call} · ${pct(p.tot_p)}` : "—"} r={graded ? p.tot_result : null} />
          <Box k={p.sharp ?? "Market"} v={p.mk_ph != null ? `${pct(p.mk_ph)} / ${pct(p.mk_pd)} / ${pct(p.mk_pa)} · ${num(p.mk_lh)} – ${num(p.mk_la)}` : "—"} />
          <Box k="Best bet" v={bp ? `${bp.label} · ${bp.pick} ${bp.am ?? ""} ${bp.book ?? ""}` : "Pass · nothing clears EV"} />
        </div>
      </section>

      {!has ? <Empty>Match insights fill in on the next model run.</Empty> : (
        <>
          <Two>
            <Card>
              <H2>At a glance</H2>
              <Mid head={[H, A]} rows={GLANCE.map((label, i) => [<span key="h" className={t(`gl.${i}.h`)}>{v(`gl.${i}.h`)}</span>, label, <span key="a" className={t(`gl.${i}.a`)}>{v(`gl.${i}.a`)}</span>])} />
            </Card>
            <Card>
              <H2 sub="% · home goals down, away across">Score chances</H2>
              <Heat grid={(g as { score_grid?: number[][] }).score_grid ?? null} lh={p.model_lh ?? 1.3} la={p.model_la ?? 1.1} home={H} away={A} />
            </Card>
          </Two>
          <Two>
            {(["h", "a"] as const).map((side) => (
              <Card key={side}>
                <H2>Matchup · {v(`mu.${side}.att`)} vs {v(`mu.${side}.def`)}</H2>
                <Mid head={[v(`mu.${side}.att`), v(`mu.${side}.def`)]} rows={MATCHUP.map((label, j) => [
                  <span key="a" className="font-semibold">{v(`mu.${side}.${j}.av`)} <span className={`text-xs ${t(`mu.${side}.${j}.ar`)}`}>({v(`mu.${side}.${j}.ar`)})</span></span>,
                  <span key="m"><span className="block">{label}</span><span className={`text-xs ${t(`mu.${side}.${j}.e`) || "text-muted"}`}>{v(`mu.${side}.${j}.e`)}</span></span>,
                  <span key="d" className="font-semibold">{v(`mu.${side}.${j}.dv`)} <span className={`text-xs ${t(`mu.${side}.${j}.dr`)}`}>({v(`mu.${side}.${j}.dr`)})</span></span>,
                ])} />
                <p className="mt-2.5 text-xs text-muted">{v(`mu.${side}.foot`)}</p>
              </Card>
            ))}
          </Two>
          <Card>
            <H2 sub="league percentile, 100 = best">Skills</H2>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(90px,170px)_minmax(0,1fr)] gap-x-3 text-[11px] uppercase tracking-wider text-dim"><div className="text-right">{H}</div><div /><div>{A}</div></div>
            {SKILLS.map((label, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(90px,170px)_minmax(0,1fr)] items-center gap-x-3 py-1.5">
                <SkillBar pct={v(`sk.${i}.hp`)} text={v(`sk.${i}.hm`)} right />
                <div className="text-center text-xs text-muted">{label}</div>
                <SkillBar pct={v(`sk.${i}.ap`)} text={v(`sk.${i}.am`)} />
              </div>
            ))}
          </Card>
          <Two>
            <Card>
              <H2>Recent form</H2>
              <div className="mb-3 flex gap-1.5">
                <Pill href="?form=overall" on={formMode === "overall"}>Last 5 overall</Pill>
                <Pill href="?form=venue" on={formMode === "venue"}>{H} home · {A} away</Pill>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <Form S={S} pre={formMode === "venue" ? "rg.h.hm" : "rg.h.o"} team={H} />
                <Form S={S} pre={formMode === "venue" ? "rg.a.aw" : "rg.a.o"} team={A} />
              </div>
            </Card>
            <Card>
              <H2>Home / away splits</H2>
              <Table head={["", v("sp.hdr.hh") || `${H} home`, v("sp.hdr.ha") || `${H} all`, v("sp.hdr.aa") || `${A} away`, v("sp.hdr.at") || `${A} all`, "League"]}
                align={["l", "r", "r", "r", "r", "r"]}
                rows={SPLITS.map((label, i) => [<span key="l" className="text-muted">{label}</span>,
                  ...["hh", "ha", "aa", "at", "lg"].map((c) => <span key={c} className={t(`sp.${i}.${c}`)}>{v(`sp.${i}.${c}`)}</span>)])} />
            </Card>
          </Two>
          <Two>
            <Card>
              <H2>Head to head</H2>
              {v("h2.0.d") ? (
                <>
                  <Table head={["Date", "Home", "Score", "Away", "Winner"]} align={["l", "l", "c", "l", "l"]}
                    rows={[0, 1, 2, 3, 4, 5].filter((i) => v(`h2.${i}.d`)).map((i) => [v(`h2.${i}.d`), v(`h2.${i}.hm`), score(v(`h2.${i}.sc`)), v(`h2.${i}.aw`), v(`h2.${i}.w`)])} />
                  <p className="mt-2.5 text-xs text-muted">{v("h2.sum")}</p>
                </>
              ) : <Empty>No recent meetings.</Empty>}
            </Card>
            <Card>
              <H2 sub="team goal totals">Value on this game</H2>
              {(vbs ?? []).length ? (
                <Table head={["Pick", "Proj", "Model", "Fair", "Best price", "EV", ""]} align={["l", "r", "r", "r", "r", "r", "l"]}
                  rows={((vbs ?? []) as ValueBet[]).map((b) => [b.pick, b.proj, pct(b.p), b.fair, b.book_am ? `${b.book_am} ${b.book ?? ""}` : "—",
                    b.ev != null ? `${(b.ev * 100).toFixed(1)}%` : "—", <Chip key="r" kind={b.result ?? "OPEN"}>{b.result ?? "OPEN"}</Chip>])} />
              ) : <Empty>No team totals logged for this game.</Empty>}
            </Card>
          </Two>
          <Card>
            <H2 sub="Pinnacle, no-vig win chances">Price movement</H2>
            <PriceChart rows={(odds ?? []) as OddsRow[]} home={H} away={A} />
            {graded && p.cl_ph != null && (
              <p className="mt-3 text-xs text-muted">Closing market: {H} {pct(p.cl_ph)} · Draw {pct(p.cl_pd)} · {A} {pct(p.cl_pa)}</p>
            )}
          </Card>
          <p className="text-xs text-dim">{v("stamp")}</p>
        </>
      )}
    </main>
  );
}

function Two({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-2">{children}</div>;
}
function Box({ k, v, r }: { k: string; v: string; r?: string | null }) {
  return (
    <div className="rounded-lg border border-line bg-panel2 px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wider text-muted">{k}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-semibold">{v}{r && <Chip>{r}</Chip>}</div>
    </div>
  );
}
function ProbBar({ p }: { p: Projection }) {
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-md">
        <div className="bg-home" style={{ width: `${p.ph * 100}%` }} />
        <div className="bg-slate-600" style={{ width: `${p.pd * 100}%` }} />
        <div className="bg-away" style={{ width: `${p.pa * 100}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted tnum"><span>{p.home} {pct(p.ph)}</span><span>Draw {pct(p.pd)}</span><span>{p.away} {pct(p.pa)}</span></div>
    </div>
  );
}
/** Rows with the label in the middle, home value left, away value right. */
function Mid({ head, rows }: { head: [string, string]; rows: React.ReactNode[][] }) {
  return (
    <div className="text-[13px]">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(110px,190px)_minmax(0,1fr)] gap-2.5 pb-1.5 text-[11px] uppercase tracking-wider text-dim"><div className="text-right">{head[0]}</div><div /><div>{head[1]}</div></div>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(110px,190px)_minmax(0,1fr)] items-center gap-2.5 border-b border-row py-2">
          <div className="text-right">{r[0]}</div><div className="text-center text-xs text-muted">{r[1]}</div><div>{r[2]}</div>
        </div>
      ))}
    </div>
  );
}
function SkillBar({ pct: p, text, right }: { pct: string; text: string; right?: boolean }) {
  const n = Number(p);
  const ok = Number.isFinite(n);
  const col = !ok ? "bg-slate-600" : n >= 60 ? "bg-good" : n < 35 ? "bg-bad" : "bg-slate-400";
  return (
    <div>
      <div className={`mb-1 truncate text-xs ${right ? "text-right" : ""}`}>{text}</div>
      <div className={`flex items-center gap-2 ${right ? "flex-row-reverse" : ""}`}>
        <div className="h-1.5 flex-1 rounded bg-[#1a2540]"><div className={`h-1.5 rounded ${col} ${right ? "ml-auto" : ""}`} style={{ width: `${ok ? n : 0}%` }} /></div>
        <span className="w-6 text-center text-xs text-muted tnum">{ok ? n : "—"}</span>
      </div>
    </div>
  );
}
function Form({ S, pre, team }: { S: Slots; pre: string; team: string }) {
  const v = (k: string) => S[k]?.[0] ?? "";
  const rows = [0, 1, 2, 3, 4].filter((i) => v(`${pre}.${i}.d`));
  return (
    <div>
      <div className="mb-1.5 font-semibold">{v(`${pre}.t`) || team}</div>
      {rows.length ? rows.map((i) => {
        const r = v(`${pre}.${i}.res`);
        return (
          <div key={i} className="grid grid-cols-[42px_1fr_40px_26px] items-center gap-2 border-b border-row py-1.5 text-[13px]">
            <span className="text-dim">{v(`${pre}.${i}.d`)}</span>
            <span className="truncate">{v(`${pre}.${i}.opp`)} <span className="text-[11px] text-dim">{v(`${pre}.${i}.ven`)} · {v(`${pre}.${i}.tbl`)}th</span></span>
            <span className="text-right font-semibold tnum">{score(v(`${pre}.${i}.sc`))}</span>
            <Chip kind={r === "W" ? "WIN" : r === "L" ? "LOSS" : "PUSH"}>{r}</Chip>
          </div>
        );
      }) : <p className="text-sm text-muted">No games yet.</p>}
      <p className="mt-2 text-xs text-muted">{v(`${pre}.rec`)}{v(`${pre}.lvl`) && ` · ${v(`${pre}.lvl`).toLowerCase()}`}</p>
    </div>
  );
}
function Heat({ grid, lh, la, home, away }: { grid: number[][] | null; lh: number; la: number; home: string; away: string }) {
  // Dixon-Coles grid from the pipeline (same matrix the model prices with); plain Poisson only as a fallback
  const f = (k: number): number => (k <= 1 ? 1 : k * f(k - 1));
  const po = (l: number, k: number) => (Math.exp(-l) * l ** k) / f(k);
  const cells: { h: number; a: number; p: number }[] = [];
  for (let h = 0; h < 6; h++) for (let a = 0; a < 6; a++) cells.push({ h, a, p: (grid?.[h]?.[a] ?? po(lh, h) * po(la, a)) * 100 });
  const top = [...cells].sort((x, y) => y.p - x.p).slice(0, 3).map((c) => `${c.h}–${c.a}`).join(" · ");
  const draw = cells.filter((c) => c.h === c.a).reduce((s, c) => s + c.p, 0);
  return (
    <div>
      <div className="grid max-w-[380px] grid-cols-[22px_repeat(6,minmax(0,1fr))] gap-1">
        <div />
        {[0, 1, 2, 3, 4, 5].map((a) => <div key={a} className="text-center text-[11px] text-muted">{a}</div>)}
        {[0, 1, 2, 3, 4, 5].map((h) => [
          <div key={`l${h}`} className="flex items-center justify-center text-[11px] text-muted">{h}</div>,
          ...cells.filter((c) => c.h === h).map((c) => {
            const al = Math.min(1, c.p / 12);
            return <div key={`${h}-${c.a}`} title={`${home} ${c.h} – ${c.a} ${away}: ${c.p.toFixed(1)}%`} className={`flex aspect-square items-center justify-center rounded-md text-xs font-semibold tnum ${al > 0.55 ? "text-bg" : "text-ink"} ${c.h === c.a ? "ring-1 ring-slate-500/60" : ""}`} style={{ background: `rgba(34,211,238,${(0.06 + al * 0.88).toFixed(2)})` }}>{c.p.toFixed(0)}</div>;
          }),
        ])}
      </div>
      <p className="mt-3 text-xs text-dim">Most likely: {top}. Draws (outlined) {draw.toFixed(0)}%. {grid ? "Dixon-Coles, from" : "Poisson, from"} projected goals {lh.toFixed(2)} – {la.toFixed(2)}.</p>
    </div>
  );
}
