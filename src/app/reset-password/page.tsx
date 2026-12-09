"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function ResetPassword() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const { error } = await supabaseBrowser().auth.updateUser({ password });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    router.replace("/"); router.refresh();
  }

  return (
    <main className="min-h-screen grid place-items-center bg-[#0b1220] text-slate-100 p-6">
      <form onSubmit={save} className="w-full max-w-sm rounded-2xl border border-[#1f2a44] bg-[#111a2e] p-8 shadow-xl">
        <div className="text-4xl font-bold tracking-tight text-cyan-400">xG</div>
        <p className="mt-1 text-sm text-slate-400">Set a new password</p>
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (8+ characters)" className="mt-6 w-full rounded-lg border border-[#1f2a44] bg-[#0b1220] px-4 py-3 outline-none focus:border-cyan-400" />
        <button disabled={busy} className="mt-4 w-full rounded-lg bg-cyan-400 py-3 font-semibold text-[#0b1220] hover:bg-cyan-300 disabled:opacity-60">
          {busy ? "Saving…" : "Save password"}
        </button>
        {err && <p className="mt-4 text-sm text-rose-400">{err}</p>}
      </form>
    </main>
  );
}
