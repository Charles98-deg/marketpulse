import { NextResponse } from "next/server";
import { fetchBeaPceDataset } from "@/lib/sources/bea";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  try {
    const dataset = await fetchBeaPceDataset();
    return NextResponse.json(dataset, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=300" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown BEA source error.";
    const notConfigured = message.includes("not configured");
    return NextResponse.json(
      {
        source: {
          id: "bea-pce-api",
          publisher: "U.S. Bureau of Economic Analysis",
          status: notConfigured ? "not_configured" : "error",
          checkedAt: new Date().toISOString(),
        },
        error: {
          code: notConfigured ? "BEA_API_KEY_MISSING" : "BEA_SOURCE_UNAVAILABLE",
          message: notConfigured
            ? "The BEA API key has not been configured."
            : "The official BEA PCE source could not be retrieved.",
          detail: process.env.NODE_ENV === "development" && !notConfigured ? message : undefined,
        },
      },
      { status: notConfigured ? 503 : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
