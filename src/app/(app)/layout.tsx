import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, TopNav } from "@/components/Nav";
import { lastRun } from "@/lib/data";
import { etTime } from "@/lib/fmt";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-line bg-deep/95 px-4 py-3 backdrop-blur sm:px-8">
        <Link href="/" className="text-2xl font-bold tracking-tight text-acc">xG</Link>
        <Suspense fallback={<div className="hidden md:block" />}><TopNav /></Suspense>
        <Suspense fallback={null}><RunStatus /></Suspense>
      </header>
      {children}
      <Suspense fallback={null}><BottomNav /></Suspense>
    </>
  );
}

async function RunStatus() {
  const run = await lastRun();
  if (!run) return null;
  const ok = run.status === "ok";
  const at = run.finished_at ?? run.started_at;
  const next = new Date(new Date(at).getTime() + 20 * 60 * 1000);
  return (
    <div className="ml-auto flex items-center gap-2.5 text-xs text-muted">
      <span aria-hidden className={`h-2 w-2 rounded-full ${ok ? "bg-good shadow-[0_0_0_3px_rgba(52,211,153,.2)]" : "bg-bad"}`} />
      <span>{ok ? "Updated" : "Last run failed"} {etTime(at)}<span className="hidden sm:inline"> · next ~{etTime(next)}</span></span>
    </div>
  );
}
