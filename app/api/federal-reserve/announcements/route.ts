import { NextResponse } from "next/server";
import { fetchFederalReserveFeed } from "@/lib/sources/federal-reserve";

export const runtime = "nodejs";
export const revalidate = 900;

export async function GET() {
  try {
    const feed = await fetchFederalReserveFeed();
    return NextResponse.json(feed, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json(
      {
        source: {
          id: "federal-reserve-monetary-policy-rss",
          publisher: "Board of Governors of the Federal Reserve System",
          status: "error",
          checkedAt: new Date().toISOString(),
        },
        error: {
          code: "FEDERAL_RESERVE_FEED_UNAVAILABLE",
          message: "The official Federal Reserve monetary-policy feed is temporarily unavailable.",
        },
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
