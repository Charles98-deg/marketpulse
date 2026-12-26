import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type CheckState = "connected" | "configured" | "not_configured" | "unavailable";

export async function GET() {
  let database: CheckState = "not_configured";

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { error } = await admin.from("sources").select("id", { head: true, count: "exact" });
      database = error ? "unavailable" : "connected";
    } catch {
      database = "unavailable";
    }
  }

  const checks = {
    database,
    gemini: process.env.GEMINI_API_KEY ? "configured" as CheckState : "not_configured" as CheckState,
    beaApi: process.env.BEA_API_KEY ? "configured" as CheckState : "not_configured" as CheckState,
    ingestionSecret: process.env.MARKETPULSE_INGESTION_SECRET ? "configured" as CheckState : "not_configured" as CheckState,
  };

  const ready = database === "connected";
  return NextResponse.json({
    status: ready ? "ok" : "degraded",
    checks,
    checkedAt: new Date().toISOString(),
  }, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
