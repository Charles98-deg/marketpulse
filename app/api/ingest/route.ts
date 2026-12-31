import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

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

async function runIngestion(request: NextRequest) {
  const secret = process.env.MARKETPULSE_INGESTION_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!secret || !supabaseUrl || !publishableKey) {
    return NextResponse.json(
      { error: "Protected ingestion is not configured on this deployment." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized ingestion request." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await fetch(
      new URL("/functions/v1/marketpulse-ingestion", supabaseUrl),
      {
        method: "POST",
        headers: {
          apikey: publishableKey,
          "Content-Type": "application/json",
          "x-marketpulse-ingestion-secret": secret,
        },
        body: "{}",
        cache: "no-store",
        signal: AbortSignal.timeout(45_000),
      },
    );
    const payload = await response.json().catch(() => ({
      error: "The ingestion service returned an invalid response.",
    }));
    return NextResponse.json(payload, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "The Supabase ingestion service could not be reached." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function GET(request: NextRequest) {
  return runIngestion(request);
}

export async function POST(request: NextRequest) {
  return runIngestion(request);
}
