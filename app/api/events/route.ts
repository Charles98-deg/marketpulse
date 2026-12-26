import { NextResponse } from "next/server";
import { assemblePrimarySourceFeed } from "@/lib/intelligence/assemble-feed";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 900;

export async function GET() {
  const { feed, unavailable } = await assemblePrimarySourceFeed();

  if (unavailable) {
    return NextResponse.json(
      {
        ...feed,
        error: {
          code: "EVENT_SOURCES_UNAVAILABLE",
          message: "No primary event sources are currently available.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(feed, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=300",
    },
  });
}
