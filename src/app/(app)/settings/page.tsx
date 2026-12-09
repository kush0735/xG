import Link from "next/link";
import { Suspense } from "react";
import { PasswordForm } from "@/components/PasswordForm";
import { Card, H2, Loading, Page, PageHead } from "@/components/ui";
import { db } from "@/lib/data";

export default function SettingsPage() {
  return <Suspense fallback={<Loading />}><Settings /></Suspense>;
}

async function Settings() {
  const s = await db();
  const { data: { user } } = await s.auth.getUser();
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
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <H2>Account</H2>
          <div className="mb-4 text-sm"><span className="text-muted">Signed in as </span><b>{user?.email}</b>
            <div className="mt-1 text-xs text-dim">Only this email can sign in.</div></div>
          <PasswordForm />
          <form action="/auth/signout" method="post" className="mt-5 border-t border-row pt-4">
            <button className="rounded-lg border border-line px-3.5 py-2.5 text-sm font-semibold">Sign out</button>
          </form>
        </Card>
        <Card>
          <H2>Model and data</H2>
          <p className="text-sm text-muted">Leagues, your books and the weekly odds key move here next, so the pipeline reads them straight from the app instead of the Sheet.</p>
          <Link href="/lab" className="mt-4 inline-block text-sm font-semibold text-acc">Open Model lab →</Link>
        </Card>
      </div>
    </Page>
  );
}
