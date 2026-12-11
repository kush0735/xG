import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { teamHref } from "@/components/GameCard";
import { PriceChart, type OddsRow } from "@/components/PriceChart";
import { Card, Chip, Empty, H2, Loading, MobileRow, Pill, Table, Tier } from "@/components/ui";
import { db, LEAGUE_NAME, type Pick, type Projection, type Slots, type ValueBet } from "@/lib/data";
import { etWhen, num, ordinal, pct, score } from "@/lib/fmt";

type P = Promise<{ id: string }>;
type SP = Promise<{ form?: string; view?: string }>;
type Read = { headline: string; verdict: string; fav: string | null; flags: string[]; sections: { title: string; text: string }[] };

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
  const [{ data: g }, { data: ins }, { data: picks }, { data: vbs }, { data: odds }, { data: rd }] = await Promise.all([
    s.from("projections").select("*").eq("game_id", id).maybeSingle(),
    s.from("insights").select("data,updated_at").eq("game_id", id).maybeSingle(),
    s.from("picks").select("*").eq("game_id", id).order("ev", { ascending: false }),
    s.from("value_bets").select("*").eq("game_id", id).eq("market", "Team total"),
    s.from("odds").select("book,market,outcome,point,price,pulled_at").eq("game_id", id).order("pulled_at").limit(5000),
    s.from("match_reads").select("read,updated_at").eq("game_id", id).maybeSingle(),
  ]);
  const view = sp.view === "read" ? "read" : "stats";
  const read = (rd?.read ?? null) as Read | null;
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
            <Link href={teamHref(p.lg, H)} className="text-xl font-bold hover:text-acc sm:text-3xl">{H}</Link>
            <div className="mt-0.5 text-[11px] text-muted sm:text-xs"><span className="sm:hidden">{v("gl.0.h").split(" · ")[0]}</span><span className="hidden sm:inline">{v("gl.0.h")}</span>{v("gl.2.h") && <span className="block tracking-wider sm:inline sm:tracking-normal"><span className="hidden sm:inline"> · </span>{v("gl.2.h").split(" · ")[0]}</span>}</div>
          </div>
          <div className="px-1 text-center sm:px-3">
            <div className="text-3xl font-bold text-acc tnum sm:text-[40px]">{graded ? `${p.hg} – ${p.ag}` : score(p.score)}</div>
            <div className="text-xs text-muted">{graded ? `projected ${score(p.score)}` : `xG ${num(p.model_lh)} – ${num(p.model_la)}`}</div>
          </div>
          <div>
            <Link href={teamHref(p.lg, A)} className="text-xl font-bold hover:text-acc sm:text-3xl">{A}</Link>
            <div className="mt-0.5 text-[11px] text-muted sm:text-xs"><span className="sm:hidden">{v("gl.0.a").split(" · ")[0]}</span><span className="hidden sm:inline">{v("gl.0.a")}</span>{v("gl.2.a") && <span className="block tracking-wider sm:inline sm:tracking-normal"><span className="hidden sm:inline"> · </span>{v("gl.2.a").split(" · ")[0]}</span>}</div>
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

      <div role="tablist" aria-label="Match views" className="flex gap-1.5 border-b border-line">
        {([["stats", "Insights"], ["read", "Match Read"]] as const).map(([k, l]) => (
          <Link key={k} role="tab" aria-selected={view === k} href={k === "stats" ? "?" : "?view=read"} scroll={false}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${view === k ? "border-acc text-ink" : "border-transparent text-muted hover:text-ink"}`}>{l}</Link>
        ))}
      </div>
      {view === "read" ? <MatchRead read={read} updated={rd?.updated_at ?? null} p={p} odds={(odds ?? []) as OddsRow[]} graded={graded} /> : <>
      {has && (
        <nav aria-label="Sections" className="sticky top-[57px] z-10 -mx-4 flex gap-1.5 overflow-x-auto border-b border-line bg-bg/95 px-4 py-2 backdrop-blur sm:-mx-8 sm:px-8">
          {[["glance", "At a glance"], ["scores", "Scores"], ["matchup", "Matchup"], ["skills", "Skills"], ["form", "Form"], ["splits", "Splits"], ["h2h", "Head to head"], ["price", "Price"]].map(([id, l]) => (
            <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-full border border-line px-3 py-1 text-[13px] text-muted hover:border-acc hover:text-ink">{l}</a>
          ))}
        </nav>
      )}
      {!has ? (
        <Card>
          <Empty>{graded ? "Match insights are kept for upcoming games only. This one is graded." : "Match insights fill in on the next model run."}</Empty>
          {graded && (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div><H2 sub="Pinnacle, no-vig win chances">Price movement</H2><PriceChart rows={(odds ?? []) as OddsRow[]} home={H} away={A} /></div>
              <div><H2>Model vs market</H2>
                <Table head={["", H, "Draw", A]} align={["l", "r", "r", "r"]} rows={[
                  ["Model", pct(p.ph), pct(p.pd), pct(p.pa)],
                  ["Market at call", pct(p.mk_ph), pct(p.mk_pd), pct(p.mk_pa)],
                  ["Closing market", pct(p.cl_ph), pct(p.cl_pd), pct(p.cl_pa)],
                ]} />
                {p.model_ll != null && <p className="mt-2.5 text-xs text-muted">Log loss: model {p.model_ll.toFixed(3)} · market {p.market_ll?.toFixed(3)} (lower is better)</p>}
              </div>
            </div>
          )}
        </Card>
      ) : (
        <>
          <Two>
            <Card className="scroll-mt-28" id="glance">
              <H2>At a glance</H2>
              <Mid head={[H, A]} rows={GLANCE.map((label, i) => [<span key="h" className={t(`gl.${i}.h`)}>{v(`gl.${i}.h`)}</span>, label, <span key="a" className={t(`gl.${i}.a`)}>{v(`gl.${i}.a`)}</span>])} />
            </Card>
            <Card className="scroll-mt-28" id="scores">
              <H2 sub="% · home goals down, away across">Score chances</H2>
              <Heat grid={(g as { score_grid?: number[][] }).score_grid ?? null} lh={p.model_lh ?? 1.3} la={p.model_la ?? 1.1} home={H} away={A} />
            </Card>
          </Two>
          <Two>
            {(["h", "a"] as const).map((side) => (
              <Card key={side} className="scroll-mt-28" id={side === "h" ? "matchup" : undefined}>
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
          <Card className="scroll-mt-28" id="skills">
            <H2 sub="league percentile, 100 = best">Skills</H2>
            <div className="grid grid-cols-2 gap-x-3 text-[11px] uppercase tracking-wider text-dim sm:grid-cols-[minmax(0,1fr)_minmax(90px,170px)_minmax(0,1fr)]"><div className="sm:text-right">{H}</div><div className="hidden sm:block" /><div className="text-right sm:text-left">{A}</div></div>
            {SKILLS.map((label, i) => (
              <div key={i} className="grid grid-cols-2 items-center gap-x-3 gap-y-1 border-b border-row py-2 last:border-0 sm:grid-cols-[minmax(0,1fr)_minmax(90px,170px)_minmax(0,1fr)] sm:border-0 sm:py-1.5">
                <div className="col-span-2 text-center text-xs text-muted sm:order-2 sm:col-span-1">{label}</div>
                <div className="sm:order-1"><SkillBar pct={v(`sk.${i}.hp`)} text={v(`sk.${i}.hm`)} right /></div>
                <div className="sm:order-3"><SkillBar pct={v(`sk.${i}.ap`)} text={v(`sk.${i}.am`)} /></div>
              </div>
            ))}
          </Card>
          <Two>
            <Card className="scroll-mt-28" id="form">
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
            <Card className="scroll-mt-28" id="splits">
              <H2>Home / away splits</H2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="text-[11px] font-semibold uppercase tracking-wider">
                      <th scope="col" />
                      <th scope="colgroup" colSpan={2} className="border-b-2 border-home px-2 pb-1 text-right text-home">{H}</th>
                      <th scope="colgroup" colSpan={2} className="border-b-2 border-away px-2 pb-1 text-right text-away">{A}</th>
                      <th scope="col" />
                    </tr>
                    <tr className="text-[11px] uppercase tracking-wider text-muted">
                      {["", "Home", "All", "Away", "All", "League"].map((h, i) => <th key={i} scope="col" className={`border-b border-line px-2 py-2 font-semibold ${i ? "text-right" : "text-left"}`}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {SPLITS.map((label, i) => (
                      <tr key={i} className="border-b border-row">
                        <td className="py-2 pr-2 text-muted">{label}</td>
                        {["hh", "ha", "aa", "at", "lg"].map((c) => <td key={c} className={`whitespace-nowrap px-2 py-2 text-right tnum ${c === "lg" ? "text-dim" : t(`sp.${i}.${c}`)}`}>{v(`sp.${i}.${c}`)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2.5 text-xs text-dim">Green or red = clearly better or worse than the league at that venue.</p>
            </Card>
          </Two>
          <Two>
            <Card className="scroll-mt-28" id="h2h">
              <H2>Head to head</H2>
              {v("h2.0.d") ? (
                <>
                  <Table cards={[0, 1, 2, 3, 4, 5].filter((i) => v(`h2.${i}.d`)).map((i) => (
                    <MobileRow key={i} title={<>{v(`h2.${i}.hm`)} <span className="text-acc tnum">{score(v(`h2.${i}.sc`))}</span> {v(`h2.${i}.aw`)}</>} lines={[v(`h2.${i}.d`)]} />
                  ))} head={["Date", "Home", "Score", "Away", "Winner"]} align={["l", "l", "c", "l", "l"]}
                    rows={[0, 1, 2, 3, 4, 5].filter((i) => v(`h2.${i}.d`)).map((i) => [v(`h2.${i}.d`), v(`h2.${i}.hm`), score(v(`h2.${i}.sc`)), v(`h2.${i}.aw`), v(`h2.${i}.w`)])} />
                  <p className="mt-2.5 text-xs text-muted">{v("h2.sum")}</p>
                </>
              ) : <Empty>No recent meetings.</Empty>}
            </Card>
            <Card className="scroll-mt-28" id="price">
              <H2 sub="Pinnacle, no-vig win chances">Price movement</H2>
              <PriceChart rows={(odds ?? []) as OddsRow[]} home={H} away={A} />
              {graded && p.cl_ph != null && <p className="mt-3 text-xs text-muted">Closing market: {H} {pct(p.cl_ph)} · Draw {pct(p.cl_pd)} · {A} {pct(p.cl_pa)}</p>}
            </Card>
          </Two>
          {(vbs ?? []).length > 0 && (
            <Card>
              <H2 sub="team goal totals">Value on this game</H2>
              <Table head={["Pick", "Proj", "Model", "Fair", "Best price", "EV", ""]} align={["l", "r", "r", "r", "r", "r", "l"]}
                rows={((vbs ?? []) as ValueBet[]).map((b) => [b.pick, b.proj, pct(b.p), b.fair, b.book_am ? `${b.book_am} ${b.book ?? ""}` : "—",
                  b.ev != null ? `${(b.ev * 100).toFixed(1)}%` : "—", <Chip key="r" kind={b.result ?? "OPEN"}>{b.result ?? "OPEN"}</Chip>])} />
            </Card>
          )}
          <p className="text-xs text-dim">{v("stamp")}</p>
        </>
      )}
      </>}
    </main>
  );
}

/** Biggest Pinnacle move on any outcome since the first logged price (no-vig), for the read. */
function priceLine(rows: OddsRow[], H: string, A: string) {
  const pin = rows.filter((r) => r.book === "pinnacle" && r.market === "h2h");
  const cur: Record<string, number> = {};
  const snaps: Record<string, number>[] = [];
  for (const t of [...new Set(pin.map((r) => r.pulled_at))]) {
    for (const r of pin.filter((x) => x.pulled_at === t)) cur[r.outcome] = Number(r.price);
    if (cur.home && cur.draw && cur.away) { const z = 1 / cur.home + 1 / cur.draw + 1 / cur.away; snaps.push({ home: 1 / cur.home / z, draw: 1 / cur.draw / z, away: 1 / cur.away / z }); }
  }
  if (snaps.length < 2) return null;
  const a = snaps[0], b = snaps[snaps.length - 1];
  const k = (["home", "draw", "away"] as const).reduce((m, o) => (Math.abs(b[o] - a[o]) > Math.abs(b[m] - a[m]) ? o : m), "home" as "home" | "draw" | "away");
  const n = k === "home" ? H : k === "away" ? A : "the draw";
  const d = Math.round((b[k] - a[k]) * 100);
  return Math.abs(d) < 2 ? "The sharp price has barely moved since it was first logged." : `Money has moved ${d > 0 ? "toward" : "away from"} ${n}: Pinnacle had ${pct(a[k])}, now ${pct(b[k])}.`;
}

function MatchRead({ read, updated, p, odds, graded }: { read: Read | null; updated: string | null; p: Projection; odds: OddsRow[]; graded: boolean }) {
  if (!read) return <Empty>The Match Read is written on the next model run.</Empty>;
  const price = priceLine(odds, p.home, p.away);
  const tone = read.verdict === "No trap signs" ? "WIN" : read.verdict === "Possible trap" ? "LOSS" : "CAUTION";
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <p className="text-lg font-semibold leading-snug sm:text-xl">{read.headline}</p>
        {graded && <p className="mt-2 text-sm text-muted">Final: {p.home} {p.hg} – {p.ag} {p.away}. This read was written before kickoff.</p>}
      </Card>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {read.sections.map((x) => (
            <Card key={x.title}>
              <H2>{x.title}</H2>
              <p className="text-[15px] leading-relaxed text-slate-200">{x.text}</p>
            </Card>
          ))}
          {price && <Card><H2>Price movement</H2><p className="text-[15px] leading-relaxed text-slate-200">{price}</p></Card>}
        </div>
        <Card className="self-start">
          <H2 sub={read.fav ? `on ${read.fav}, the market favourite` : undefined}>Trap check</H2>
          <div className="mb-3"><Chip kind={tone}>{read.verdict.toUpperCase()}</Chip></div>
          {read.flags.length ? (
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-slate-200 marker:text-away">{read.flags.map((f) => <li key={f}>{f}</li>)}</ul>
          ) : <p className="text-sm text-muted">{read.fav ? "Form, rest, schedule and the model all back the favourite's price." : "No side is a clear market favourite."}</p>}
          <p className="mt-4 border-t border-row pt-3 text-xs text-dim">Checks: weak recent results, results better than the chances, rest disadvantage, crowded fixture list, a cup or European game right after, and the model below the market.</p>
        </Card>
      </div>
      <p className="text-xs text-dim">Commentary written from the model&apos;s numbers. It doesn&apos;t change any probability.{updated ? ` Updated ${etWhen(updated)}.` : ""}</p>
    </div>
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
/** Rows with the label in the middle, home value left, away value right. On phones the label sits above the two values. */
function Mid({ head, rows }: { head: [string, string]; rows: React.ReactNode[][] }) {
  const grid = "grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_minmax(110px,190px)_minmax(0,1fr)] gap-x-2.5";
  return (
    <div className="text-[13px]">
      <div className={`${grid} pb-1.5 text-[11px] uppercase tracking-wider text-dim`}><div className="sm:text-right">{head[0]}</div><div className="hidden sm:block" /><div className="text-right sm:text-left">{head[1]}</div></div>
      {rows.map((r, i) => (
        <div key={i} className={`${grid} items-center gap-y-1 border-b border-row py-2`}>
          <div className="col-span-2 text-center text-xs text-muted sm:order-2 sm:col-span-1">{r[1]}</div>
          <div className="sm:order-1 sm:text-right">{r[0]}</div>
          <div className="text-right sm:order-3 sm:text-left">{r[2]}</div>
        </div>
      ))}
    </div>
  );
}
function SkillBar({ pct: p, text, right }: { pct: string; text: string; right?: boolean }) {
  const n = Number(p);
  const ok = Number.isFinite(n);
  const col = !ok ? "bg-slate-600" : n >= 60 ? "bg-good" : n < 35 ? "bg-bad" : "bg-slate-400";
  const [lvl, ...rest] = text.split(" · ");
  return (
    <div className="min-w-0">
      <div className={`mb-1 flex items-baseline gap-1.5 text-xs ${right ? "sm:flex-row-reverse" : "flex-row-reverse justify-end sm:flex-row sm:justify-start"}`}>
        <b className="tnum text-ink">{ok ? n : "—"}</b>
        <span className="truncate text-muted" title={text}><span className="text-ink">{lvl}</span>{rest.length ? ` · ${rest.join(" · ")}` : ""}</span>
      </div>
      <div className={`h-1.5 rounded bg-[#1a2540] ${right ? "sm:rotate-180" : "rotate-180 sm:rotate-0"}`}>
        <div className={`h-1.5 rounded ${col}`} style={{ width: `${ok ? n : 0}%` }} />
      </div>
    </div>
  );
}
function Form({ S, pre, team }: { S: Slots; pre: string; team: string }) {
  const v = (k: string) => S[k]?.[0] ?? "";
  const rows = [0, 1, 2, 3, 4].filter((i) => v(`${pre}.${i}.d`));
  return (
    <div className="min-w-0">
      <div className="mb-1.5 font-semibold">{v(`${pre}.t`) || team}</div>
      {rows.length ? (
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-dim">
              <th scope="col" className="py-1.5 pr-2 text-left font-semibold">Date</th>
              <th scope="col" className="py-1.5 pr-2 text-left font-semibold">Opponent</th>
              <th scope="col" className="py-1.5 pr-2 text-left font-semibold">Opp pos</th>
              <th scope="col" className="py-1.5 text-left font-semibold">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => {
              const r = v(`${pre}.${i}.res`);
              const ven = v(`${pre}.${i}.ven`);
              return (
                <tr key={i} className="border-t border-row">
                  <td className="py-2 pr-2 text-dim tnum">{v(`${pre}.${i}.d`)}</td>
                  <td className="py-2 pr-2"><span className="text-dim">{ven === "Home" ? "vs" : "@"}</span> {v(`${pre}.${i}.opp`)}</td>
                  <td className={`py-2 pr-2 tnum ${{ hard: "text-away", soft: "text-lean" }[S[`${pre}.${i}.tbl`]?.[1] ?? ""] ?? "text-muted"}`}>{ordinal(v(`${pre}.${i}.tbl`))}</td>
                  <td className="py-2">
                    <span className="inline-flex items-center gap-2">
                      <Chip kind={r === "W" ? "WIN" : r === "L" ? "LOSS" : "PUSH"}>{r}</Chip>
                      <span className="font-semibold tnum">{score(v(`${pre}.${i}.sc`))}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="text-sm text-muted">No games yet.</p>}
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
            return <div key={`${h}-${c.a}`} title={`${home} ${c.h} – ${c.a} ${away}: ${c.p.toFixed(1)}%`} className={`flex aspect-square items-center justify-center rounded-md text-xs font-semibold tnum ${al > 0.55 ? "text-bg" : "text-ink"} ${c.h === c.a ? "ring-2 ring-inset ring-white/50" : ""}`} style={{ background: `rgba(34,211,238,${(0.06 + al * 0.88).toFixed(2)})` }}>{c.p < 0.5 ? "<1" : c.p.toFixed(0)}</div>;
          }),
        ])}
      </div>
      <p className="mt-3 text-xs text-dim">Most likely: {top}. Draws (outlined) {draw.toFixed(0)}%. {grid ? "Dixon-Coles, from" : "Poisson, from"} projected goals {lh.toFixed(2)} – {la.toFixed(2)}.</p>
    </div>
  );
}
