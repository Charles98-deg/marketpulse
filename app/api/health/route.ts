import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type CheckState = "connected" | "available" | "configured" | "not_configured" | "unavailable";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  let database: CheckState = "not_configured";
  let serverDatabase: CheckState = "not_configured";
  let feedbackSchema: CheckState = "not_configured";
  let analysisRateLimit: CheckState = "not_configured";
  let workspaceSchema: CheckState = "not_configured";

  if (supabaseUrl && publishableKey) {
    try {
      const response = await fetch(
        new URL("/rest/v1/sources?select=id&limit=1", supabaseUrl),
        {
          headers: {
            apikey: publishableKey,
            Authorization: "Bearer " + publishableKey,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
        },
      );
      database = response.ok ? "connected" : "unavailable";
    } catch {
      database = "unavailable";
    }
  }



  let beaApi: CheckState = process.env.BEA_API_KEY ? "configured" : "not_configured";
  if (beaApi === "not_configured") {
    try {
      const response = await fetch(
        "https://fred.stlouisfed.org/graph/fredgraph.csv?id=PCEPI,PCEPILFE",
        { headers: { Accept: "text/csv" }, cache: "no-store", signal: AbortSignal.timeout(8_000) },
      );
      const header = response.ok ? (await response.text()).split(/\r?\n/, 1)[0] ?? "" : "";
      beaApi = header.includes("PCEPI") && header.includes("PCEPILFE") ? "available" : "unavailable";
    } catch {
      beaApi = "unavailable";
    }
  }

  let ingestion: CheckState = "not_configured";
  if (supabaseUrl && publishableKey && process.env.MARKETPULSE_INGESTION_SECRET) {
    try {
      const response = await fetch(
        new URL("/functions/v1/marketpulse-ingestion", supabaseUrl),
        {
          method: "GET",
          headers: {
            apikey: publishableKey,
            "x-marketpulse-ingestion-secret": process.env.MARKETPULSE_INGESTION_SECRET,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      const edgeChecks = payload && typeof payload === "object" && "checks" in payload &&
        (payload as { checks?: unknown }).checks && typeof (payload as { checks?: unknown }).checks === "object"
        ? (payload as { checks: Record<string, unknown> }).checks
        : {};
      ingestion = response.ok ? "available" : "unavailable";
      serverDatabase = edgeChecks.database === true ? "connected" : "unavailable";
      feedbackSchema = edgeChecks.feedbackSchema === true ? "available" : "unavailable";
      analysisRateLimit = edgeChecks.analysisRateLimit === true ? "available" : "unavailable";
      workspaceSchema = edgeChecks.workspaceSchema === true ? "available" : "unavailable";
    } catch {
      ingestion = "unavailable";
    }
  }

  const checks = {
    auth: supabaseUrl && publishableKey ? "configured" as CheckState : "not_configured" as CheckState,
    database,
    serverDatabase,
    feedbackSchema,
    analysisRateLimit,
    workspaceSchema,
    gemini: process.env.GEMINI_API_KEY ? "configured" as CheckState : "not_configured" as CheckState,
    beaApi,
    ingestion,
  };

  const blockers: string[] = [];
  if (checks.auth !== "configured") blockers.push("Supabase browser authentication is not configured.");
  if (checks.database !== "connected") blockers.push("Supabase public database connection is not healthy.");
  if (checks.serverDatabase !== "connected") blockers.push("Supabase project-side database access through the protected Edge Function is unavailable.");
  if (checks.feedbackSchema !== "available") blockers.push("Supabase migration 0008 (beta feedback) is not applied or is unavailable to the server.");
  if (checks.analysisRateLimit !== "available") blockers.push("Supabase migration 0009 (AI analysis rate limits) is not available to the server.");
  if (checks.workspaceSchema !== "available") blockers.push("Supabase migration 0006 (private research workspace) is not available to the server.");
  if (checks.gemini !== "configured") blockers.push("Gemini AI analysis is not configured.");
  if (checks.beaApi !== "configured" && checks.beaApi !== "available") blockers.push("Neither direct BEA API access nor the FRED PCE fallback is available.");
  if (checks.ingestion !== "available") blockers.push("The protected Supabase ingestion Edge Function is not configured or healthy.");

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
