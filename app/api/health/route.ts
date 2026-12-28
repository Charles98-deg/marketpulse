import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type CheckState = "connected" | "available" | "configured" | "not_configured" | "unavailable";

export async function GET() {
  const supabaseUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const serviceRoleKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  let database: CheckState = "not_configured";
  let feedbackSchema: CheckState = "not_configured";

  if (supabaseUrl && serviceRoleKey) {
    try {
      const admin = createAdminClient();
      const [sourcesResult, feedbackResult] = await Promise.all([
        admin.from("sources").select("id", { head: true, count: "exact" }),
        admin.from("beta_feedback").select("id", { head: true, count: "exact" }),
      ]);

      database = sourcesResult.error ? "unavailable" : "connected";
      feedbackSchema = feedbackResult.error ? "unavailable" : "available";
    } catch {
      database = "unavailable";
      feedbackSchema = "unavailable";
    }
  }

  const checks = {
    auth: supabaseUrl && publishableKey ? "configured" as CheckState : "not_configured" as CheckState,
    database,
    feedbackSchema,
    gemini: process.env.GEMINI_API_KEY ? "configured" as CheckState : "not_configured" as CheckState,
    beaApi: process.env.BEA_API_KEY ? "configured" as CheckState : "not_configured" as CheckState,
    ingestion: process.env.MARKETPULSE_INGESTION_SECRET && serviceRoleKey
      ? "configured" as CheckState
      : "not_configured" as CheckState,
  };

  const blockers: string[] = [];
  if (checks.auth !== "configured") blockers.push("Supabase browser authentication is not configured.");
  if (checks.database !== "connected") blockers.push("Supabase database connection is not healthy.");
  if (checks.feedbackSchema !== "available") blockers.push("Supabase migration 0008 (beta feedback) is not applied or is unavailable.");
  if (checks.gemini !== "configured") blockers.push("Gemini AI analysis is not configured.");
  if (checks.beaApi !== "configured") blockers.push("BEA API access is not configured; PCE series data will be unavailable.");
  if (checks.ingestion !== "configured") blockers.push("Scheduled source ingestion is not configured.");

  const readyForBeta = blockers.length === 0;

  return NextResponse.json({
    status: readyForBeta ? "ok" : "degraded",
    readyForBeta,
    checks,
    blockers,
    checkedAt: new Date().toISOString(),
  }, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
