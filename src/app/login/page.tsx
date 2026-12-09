"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Mode = "signin" | "create" | "forgot";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const sb = supabaseBrowser();
    const back = `${window.location.origin}/auth/callback`;
    try {
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/"); router.refresh(); return;
      }
      if (mode === "create") {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: back } });
        if (error) throw error;
        if (data.session) { router.replace("/"); router.refresh(); return; }
        setMsg({ ok: true, text: "Check your email once to confirm the account. After that, sign in with your password." });
      }
      if (mode === "forgot") {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${back}?next=/reset-password` });
        if (error) throw error;
        setMsg({ ok: true, text: "Check your email for a link to set a new password." });
      }
    } catch (err) {
      const t = err instanceof Error ? err.message : String(err);
      setMsg({ ok: false, text: /Database error saving new user|closed/i.test(t) ? "This email isn't allowed to use xG." : t });
    } finally { setBusy(false); }
  }

  const title = mode === "signin" ? "Sign in" : mode === "create" ? "Create your password" : "Reset your password";
  const action = mode === "signin" ? "Sign in" : mode === "create" ? "Create account" : "Send reset link";
  const input = "mt-3 w-full rounded-lg border border-[#1f2a44] bg-[#0b1220] px-4 py-3 outline-none focus:border-cyan-400";

  return (
    <main className="min-h-screen grid place-items-center bg-[#0b1220] text-slate-100 p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-[#1f2a44] bg-[#111a2e] p-8 shadow-xl">
        <div className="text-4xl font-bold tracking-tight text-cyan-400">xG</div>
        <p className="mt-1 text-sm text-slate-400">{title}</p>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className={`${input} mt-6`} />
        {mode !== "forgot" && (
          <input type="password" required minLength={8} autoComplete={mode === "create" ? "new-password" : "current-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "create" ? "Choose a password (8+ characters)" : "Password"} className={input} />
        )}
        <button disabled={busy} className="mt-4 w-full rounded-lg bg-cyan-400 py-3 font-semibold text-[#0b1220] hover:bg-cyan-300 disabled:opacity-60">
          {busy ? "Please wait…" : action}
        </button>
        {msg && <p className={`mt-4 text-sm ${msg.ok ? "text-emerald-400" : "text-rose-400"}`}>{msg.text}</p>}
        <div className="mt-6 flex justify-between text-sm text-slate-400">
          {mode !== "signin" ? <button type="button" onClick={() => { setMode("signin"); setMsg(null); }} className="hover:text-cyan-300">Back to sign in</button>
            : <button type="button" onClick={() => { setMode("create"); setMsg(null); }} className="hover:text-cyan-300">First time? Create password</button>}
          {mode === "signin" && <button type="button" onClick={() => { setMode("forgot"); setMsg(null); }} className="hover:text-cyan-300">Forgot password?</button>}
        </div>
      </form>
    </main>
  );
}
