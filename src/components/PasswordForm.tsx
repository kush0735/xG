"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function PasswordForm() {
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setMsg("Use at least 8 characters.");
    setBusy(true);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    setBusy(false);
    setPw("");
    setMsg(error ? error.message : "Password changed.");
  }
  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <label htmlFor="pw" className="text-xs font-semibold text-muted">New password</label>
      <input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)}
        className="rounded-lg border border-line bg-panel2 px-3 py-2.5 text-ink outline-none focus:border-acc" />
      <div className="flex items-center gap-3">
        <button disabled={busy} className="rounded-lg bg-acc px-3.5 py-2.5 text-sm font-bold text-bg disabled:opacity-60">Change password</button>
        <span aria-live="polite" className="text-xs text-muted">{msg}</span>
      </div>
    </form>
  );
}
