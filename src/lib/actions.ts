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
