"use client";
import { useActionState } from "react";
import { saveSettings } from "@/lib/actions";

const LEAGUES = [["EPL", "Premier League"], ["BUN", "Bundesliga"], ["SA", "Serie A"], ["L1", "Ligue 1"], ["LL", "La Liga"]];
const BOOKS = [["draftkings", "DraftKings"], ["fanduel", "FanDuel"], ["betmgm", "BetMGM"], ["williamhill_us", "Caesars"], ["espnbet", "ESPN BET"],
  ["fanatics", "Fanatics"], ["betrivers", "BetRivers"], ["ballybet", "Bally Bet"], ["hardrockbet", "Hard Rock"]];

export function SettingsForm({ leagues, books, days, keyHint }: { leagues: string[]; books: string[]; days: number; keyHint: string }) {
  const [msg, act, busy] = useActionState(saveSettings, "");
  const extra = books.filter((b) => !BOOKS.some(([k]) => k === b)).join(", ");
  const box = "flex items-center gap-2.5 py-1.5 text-sm";
  return (
    <form action={act} className="grid gap-4 lg:grid-cols-2">
      <fieldset className="rounded-2xl border border-line bg-panel p-5">
        <legend className="px-1 font-semibold">Leagues</legend>
        {LEAGUES.map(([k, n]) => (
          <label key={k} className={box}><input type="checkbox" name="league" value={k} defaultChecked={leagues.includes(k)} className="h-[18px] w-[18px] accent-cyan-400" /> {n} ({k})</label>
        ))}
        <label className="mt-3 flex items-center gap-3 text-sm">Days ahead to load
          <input type="number" name="days_ahead" min={1} max={7} defaultValue={days} className="w-20 rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-ink" /></label>
      </fieldset>
      <fieldset className="rounded-2xl border border-line bg-panel p-5">
        <legend className="px-1 font-semibold">Your books</legend>
        <p className="mb-2 text-xs text-muted">Best bets and value prices come from these. Pinnacle is always read as the sharp line.</p>
        <div className="grid grid-cols-2">
          {BOOKS.map(([k, n]) => (
            <label key={k} className={box}><input type="checkbox" name="book" value={k} defaultChecked={books.includes(k)} className="h-[18px] w-[18px] accent-cyan-400" /> {n}</label>
          ))}
        </div>
        <label className="mt-3 block text-xs text-muted">Other book keys (comma separated)
          <input name="books_extra" defaultValue={extra} className="mt-1 w-full rounded-lg border border-line bg-panel2 px-3 py-2 text-sm text-ink" /></label>
      </fieldset>
      <fieldset className="rounded-2xl border border-line bg-panel p-5 lg:col-span-2">
        <legend className="px-1 font-semibold">Odds key</legend>
        <label htmlFor="sgo" className="text-xs font-semibold text-muted">SportsGameOdds key {keyHint && <span className="font-normal">· current key ends in {keyHint}</span>}</label>
        <input id="sgo" name="sgo_key" type="password" autoComplete="off" placeholder={keyHint ? "Paste a new key to replace it" : "Paste the key"}
          className="mt-1.5 w-full max-w-lg rounded-lg border border-line bg-panel2 px-3 py-2.5 text-ink" />
        <p className="mt-1.5 text-xs text-dim">Paste the new key here each week. Leave it empty to keep the current one.</p>
      </fieldset>
      <div className="flex items-center gap-3 lg:col-span-2">
        <button disabled={busy} className="rounded-lg bg-acc px-4 py-2.5 text-sm font-bold text-bg disabled:opacity-60">{busy ? "Saving…" : "Save settings"}</button>
        <span aria-live="polite" className="text-sm text-muted">{msg}</span>
      </div>
    </form>
  );
}
