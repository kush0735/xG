"use client";
import { useState, useTransition } from "react";
import { runPipeline } from "@/lib/actions";

export function RunButtons() {
  const [msg, setMsg] = useState("");
  const [busy, start] = useTransition();
  const go = (train: boolean) => start(async () => setMsg(await runPipeline(train)));
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => go(false)} className="rounded-lg bg-acc px-3.5 py-2.5 text-sm font-bold text-bg disabled:opacity-60">Run now</button>
        <button disabled={busy} onClick={() => go(true)} className="rounded-lg border border-line px-3.5 py-2.5 text-sm font-semibold disabled:opacity-60">Retrain now</button>
      </div>
      <p aria-live="polite" className="mt-2 min-h-5 text-xs text-muted">{busy ? "Starting…" : msg}</p>
    </div>
  );
}
