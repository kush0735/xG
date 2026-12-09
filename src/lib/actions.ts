"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";

/** Starts the GitHub pipeline through the owner-only database function. */
export async function runPipeline(train: boolean): Promise<string> {
  const s = await supabaseServer();
  const { error } = await s.rpc("run_pipeline", { train });
  revalidatePath("/lab");
  return error ? `Could not start: ${error.message}` : train ? "Retrain started. It takes about 10 minutes." : "Run started. New numbers in about a minute.";
}

const EDITABLE = new Set(["leagues_on", "my_books", "sgo_key", "days_ahead"]);

/** Saves the app-owned settings the pipeline reads on its next run. */
export async function saveSettings(_: string, form: FormData): Promise<string> {
  const s = await supabaseServer();
  const leagues = form.getAll("league").map(String).join(",");
  const books = [...form.getAll("book").map(String), ...String(form.get("books_extra") ?? "").split(",").map((b) => b.trim().toLowerCase()).filter(Boolean)];
  const days = Math.max(1, Math.min(7, Number(form.get("days_ahead") ?? 3) || 3));
  const key = String(form.get("sgo_key") ?? "").trim();
  if (!leagues) return "Pick at least one league.";
  if (!books.length) return "Pick at least one book.";
  const updates: [string, string][] = [["leagues_on", leagues], ["my_books", [...new Set(books)].join(",")], ["days_ahead", String(days)]];
  if (key) updates.push(["sgo_key", key]);
  for (const [k, v] of updates) {
    if (!EDITABLE.has(k)) continue;
    const { error, count } = await s.from("settings").update({ value: v, updated_at: new Date().toISOString() }, { count: "exact" }).eq("key", k);
    if (error) return `Could not save ${k}: ${error.message}`;
    if (!count) return "Settings aren't set up yet. They appear after the next model run.";
  }
  revalidatePath("/settings");
  return key ? "Saved, including the new odds key. The next run uses them." : "Saved. The next run uses them.";
}
