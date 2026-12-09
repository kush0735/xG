"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { setState("error"); setMsg(error.message); } else setState("sent");
  }

  return (
    <main className="min-h-screen grid place-items-center bg-[#0b1220] text-slate-100 p-6">
      <form onSubmit={send} className="w-full max-w-sm rounded-2xl border border-[#1f2a44] bg-[#111a2e] p-8 shadow-xl">
        <div className="text-4xl font-bold tracking-tight text-cyan-400">xG</div>
        <p className="mt-1 text-sm text-slate-400">Soccer model · sign in with a link sent to your email</p>
        <input
          type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
          className="mt-6 w-full rounded-lg border border-[#1f2a44] bg-[#0b1220] px-4 py-3 outline-none focus:border-cyan-400"
        />
        <button disabled={state === "sending"} className="mt-4 w-full rounded-lg bg-cyan-400 py-3 font-semibold text-[#0b1220] hover:bg-cyan-300 disabled:opacity-60">
          {state === "sending" ? "Sending…" : "Send sign-in link"}
        </button>
        {state === "sent" && <p className="mt-4 text-sm text-emerald-400">Check your email and tap the link.</p>}
        {state === "error" && <p className="mt-4 text-sm text-rose-400">{msg}</p>}
      </form>
    </main>
  );
}
