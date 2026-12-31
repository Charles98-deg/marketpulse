import { NextResponse } from "next/server";
import { fetchBlsDataset } from "@/lib/sources/bls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 3600;

export async function GET() {
  try {
    const dataset = await fetchBlsDataset();
    return NextResponse.json(dataset, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown BLS connector error.";
    console.warn("[MarketPulse BLS economic-data adapter]", message);
    return NextResponse.json(
      {
        source: {
          id: "bls-public-data-api",
          publisher: "U.S. Bureau of Labor Statistics",
          status: "error",
          checkedAt: new Date().toISOString(),
        },
        error: {
          code: "BLS_SOURCE_UNAVAILABLE",
          message: "The BLS source could not be reached or returned an invalid response.",
          detail: process.env.NODE_ENV === "development" ? message : undefined,
        },
      },
      {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
