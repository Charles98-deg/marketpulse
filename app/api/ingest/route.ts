import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { assemblePrimarySourceFeed } from "@/lib/intelligence/assemble-feed";
import { persistPrimarySourceFeed } from "@/lib/ingestion/persist-primary-source-feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const expectedSecret = process.env.MARKETPULSE_INGESTION_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  const suppliedSecret = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!expectedSecret || !suppliedSecret) return false;

  const expected = Buffer.from(expectedSecret);
  const supplied = Buffer.from(suppliedSecret);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function POST(request: NextRequest) {
  if (!process.env.MARKETPULSE_INGESTION_SECRET) {
    return NextResponse.json(
      { error: "Ingestion is not configured on this deployment." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized ingestion request." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { feed, unavailable } = await assemblePrimarySourceFeed();
  if (unavailable) {
    return NextResponse.json(
      { error: "All primary event sources are unavailable.", sources: feed.sources },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const persistence = await persistPrimarySourceFeed(feed);
  if (persistence.status === "not_configured") {
    return NextResponse.json(
      {
        error: "The Supabase database is not configured.",
        fetchedAt: feed.fetchedAt,
        eventCount: feed.events.length,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (persistence.status === "failed") {
    return NextResponse.json(
      {
        error: "Source data was fetched but could not be persisted.",
        detail: process.env.NODE_ENV === "development" ? persistence.message : undefined,
        fetchedAt: feed.fetchedAt,
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      status: "stored",
      fetchedAt: feed.fetchedAt,
      ...persistence,
      sources: feed.sources,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
