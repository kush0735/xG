import { supabaseServer } from "@/lib/supabase/server";

export type Projection = {
  game_id: string; lg: string; kickoff: string; kickoff_et: string | null; home: string; away: string;
  model_lh: number | null; model_la: number | null; ph: number; pd: number; pa: number;
  tier: string; winner_call: string; winner_short: string | null; win_p: number | null; score: string | null;
  ah_line: number | null; ah_side: string | null; ah_p: number | null; ah_call: string | null;
  tot_line: number | null; tot_side: string | null; tot_p: number | null; tot_call: string | null;
  fair_ah: number | null; fair_tot: number | null;
  mk_ph: number | null; mk_pd: number | null; mk_pa: number | null; mk_lh: number | null; mk_la: number | null;
  sharp: string | null; model_src: string | null; status: string | null; hg: number | null; ag: number | null; result: string | null;
  cl_ph?: number | null; cl_pd?: number | null; cl_pa?: number | null; score_grid?: number[][] | null;
  winner_ok: number | null; ah_result: string | null; tot_result: string | null; model_ll: number | null; market_ll: number | null;
};
export type Pick = {
  key: string; game_id: string; market: string; outcome: string; point: number | null; pick: string; book: string | null; am: string | null;
  ev: number | null; label: string | null; status: string | null; result: string | null; p_model: number | null; p_blend: number | null;
};
export type ValueBet = {
  key: string; game_id: string; lg: string; kickoff: string; home: string; away: string; market: string; pick: string;
  p: number | null; fair: string | null; proj: string | null; book: string | null; book_am: string | null; ev: number | null;
  status: string | null; actual: string | null; result: string | null;
};
export type Slots = Record<string, [string, string]>;
export type Run = { id: number; started_at: string; finished_at: string | null; status: string; trigger: string | null; n_games: number | null; seconds: number | null; messages: Record<string, string> | null };

export const LEAGUES = ["EPL", "BUN", "SA", "L1", "LL"] as const;
export const LEAGUE_NAME: Record<string, string> = { EPL: "Premier League", BUN: "Bundesliga", SA: "Serie A", L1: "Ligue 1", LL: "La Liga" };

export async function db() {
  return supabaseServer();
}

/** Ungraded games, soonest first. */
export async function openProjections() {
  const s = await db();
  const { data } = await s.from("projections").select("*").neq("status", "GRADED").order("kickoff");
  return (data ?? []) as Projection[];
}
export async function gradedProjections(sinceIso?: string) {
  const s = await db();
  let q = s.from("projections").select("*").eq("status", "GRADED").order("kickoff", { ascending: false });
  if (sinceIso) q = q.gte("kickoff", sinceIso);
  const { data } = await q;
  return (data ?? []) as Projection[];
}
/** Best BET/LEAN pick per game (highest EV). */
export async function bestPicks(gameIds: string[]) {
  if (!gameIds.length) return {} as Record<string, Pick>;
  const s = await db();
  const { data } = await s.from("picks").select("*").in("game_id", gameIds).in("label", ["BET", "LEAN"]);
  const out: Record<string, Pick> = {};
  for (const p of (data ?? []) as Pick[]) if (!out[p.game_id] || (p.ev ?? 0) > (out[p.game_id].ev ?? 0)) out[p.game_id] = p;
  return out;
}
export async function lastRun() {
  const s = await db();
  const { data } = await s.from("runs").select("*").order("started_at", { ascending: false }).limit(1).maybeSingle();
  return data as Run | null;
}

export type Move = { outcome: "home" | "draw" | "away"; from: number; to: number };
/** Biggest Pinnacle 1X2 move (no-vig) per game since its first logged price. */
export async function priceMoves(gameIds: string[]) {
  const out: Record<string, Move> = {};
  if (!gameIds.length) return out;
  const s = await db();
  const { data } = await s.from("odds").select("game_id,outcome,price,pulled_at").in("game_id", gameIds).eq("book", "pinnacle").eq("market", "h2h").order("pulled_at").limit(20000);
  const by: Record<string, { outcome: string; price: number; pulled_at: string }[]> = {};
  for (const r of data ?? []) (by[r.game_id] ??= []).push(r);
  for (const [g, rows] of Object.entries(by)) {
    const snaps: Record<string, number>[] = [];
    const cur: Record<string, number> = {};
    for (const t of [...new Set(rows.map((r) => r.pulled_at))]) {
      for (const r of rows.filter((x) => x.pulled_at === t)) cur[r.outcome] = Number(r.price);
      if (cur.home && cur.draw && cur.away) {
        const s2 = 1 / cur.home + 1 / cur.draw + 1 / cur.away;
        snaps.push({ home: 1 / cur.home / s2, draw: 1 / cur.draw / s2, away: 1 / cur.away / s2 });
      }
    }
    if (snaps.length < 2) continue;
    const a = snaps[0], b = snaps[snaps.length - 1];
    const k = (["home", "draw", "away"] as const).reduce((m, o) => (Math.abs(b[o] - a[o]) > Math.abs(b[m] - a[m]) ? o : m), "home" as Move["outcome"]);
    out[g] = { outcome: k, from: a[k], to: b[k] };
  }
  return out;
}
