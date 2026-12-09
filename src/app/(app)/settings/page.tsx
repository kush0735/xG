import Link from "next/link";
import { Suspense } from "react";
import { PasswordForm } from "@/components/PasswordForm";
import { SettingsForm } from "@/components/SettingsForm";
import { Card, H2, Loading, Page, PageHead } from "@/components/ui";
import { db } from "@/lib/data";

export default function SettingsPage() {
  return <Suspense fallback={<Loading />}><Settings /></Suspense>;
}

async function Settings() {
  const s = await db();
  const [{ data: { user } }, { data: rows }] = await Promise.all([s.auth.getUser(), s.from("settings").select("key,value")]);
  const get = (k: string) => (rows ?? []).find((r) => r.key === k)?.value ?? "";
  const ready = (rows ?? []).some((r) => r.key === "leagues_on");
  const key = get("sgo_key");
  return (
    <Page>
      <PageHead title="Settings" sub="Account and app." />
      <div className="grid gap-4 md:hidden">
        <Card>
          <H2>More pages</H2>
          <div className="flex flex-col">
            <Link href="/teams" className="border-b border-row py-3 font-semibold">Teams →</Link>
            <Link href="/lab" className="py-3 font-semibold">Model lab →</Link>
          </div>
        </Card>
      </div>
      <div className="grid gap-4">
        <Card>
          <H2>Account</H2>
          <div className="mb-4 text-sm"><span className="text-muted">Signed in as </span><b>{user?.email}</b>
            <div className="mt-1 text-xs text-dim">Only this email can sign in.</div></div>
          <PasswordForm />
          <form action="/auth/signout" method="post" className="mt-5 border-t border-row pt-4">
            <button className="rounded-lg border border-line px-3.5 py-2.5 text-sm font-semibold">Sign out</button>
          </form>
        </Card>
      </div>
      <h2 className="mt-2 text-lg font-semibold">Model and data</h2>
      {ready ? (
        <SettingsForm leagues={get("leagues_on").split(",").map((x: string) => x.trim().toUpperCase())} books={get("my_books").split(",").map((x: string) => x.trim())}
          days={Number(get("days_ahead")) || 3} keyHint={key ? key.slice(-4) : ""} />
      ) : <Card><p className="text-sm text-muted">These appear after the next model run copies them over from the Sheet.</p></Card>}
    </Page>
  );
}
