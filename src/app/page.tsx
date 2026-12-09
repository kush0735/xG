import { Suspense } from "react";
import { supabaseServer } from "@/lib/supabase/server";

/** Phase 0 placeholder: proves sign-in and data access work. The real Board replaces this after the designs are approved. */
export default function Home() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#0b1220] p-8 text-slate-400">Loading…</main>}>
      <Status />
    </Suspense>
  );
}

async function Status() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ count: games }, { data: run }] = await Promise.all([
    supabase.from("projections").select("*", { count: "exact", head: true }),
    supabase.from("runs").select("finished_at,status").order("started_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return (
    <main className="min-h-screen bg-[#0b1220] text-slate-100 p-8">
      <div className="mx-auto max-w-3xl">
        <div className="text-5xl font-bold tracking-tight text-cyan-400">xG</div>
        <div className="mt-2 flex items-center gap-4 text-slate-400">
          <span>Signed in as {user?.email}</span>
          <form action="/auth/signout" method="post"><button className="text-sm text-cyan-300 hover:text-cyan-200">Sign out</button></form>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#1f2a44] bg-[#111a2e] p-6">
            <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">Projections in database</div>
            <div className="mt-2 text-4xl font-bold">{games ?? "—"}</div>
          </div>
          <div className="rounded-2xl border border-[#1f2a44] bg-[#111a2e] p-6">
            <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">Last model run</div>
            <div className="mt-2 text-xl font-semibold">{run ? `${run.status} · ${new Date(run.finished_at ?? "").toLocaleString("en-US", { timeZone: "America/New_York" })}` : "not connected yet"}</div>
          </div>
        </div>
        <p className="mt-8 text-sm text-slate-500">Setup page. The Board, Match, Picks and other pages are built after you approve the designs.</p>
      </div>
    </main>
  );
}
