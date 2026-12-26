import { NextResponse, type NextRequest } from "next/server";
import { analyzePublishedEvent, getStoredPublicAnalysis } from "@/lib/ai/gemini-analysis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI analysis is not configured. Add a server-side Gemini API key." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 2_048) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON body is required." }, { status: 400 });
  }

  const eventId = typeof body === "object" && body !== null && "eventId" in body
    ? body.eventId
    : null;
  if (typeof eventId !== "string" || eventId.length < 1 || eventId.length > 512) {
    return NextResponse.json({ error: "A valid event identifier is required." }, { status: 400 });
  }

  try {
    const result = await analyzePublishedEvent(eventId);
    if (result.status === "not_found") {
      return NextResponse.json({ error: "The event is no longer in the primary-source feed." }, { status: 404 });
    }
    if (result.status === "not_published") {
      return NextResponse.json({ error: "Analysis is available after the publisher releases the event." }, { status: 409 });
    }
    if (result.status === "insufficient_evidence") {
      return NextResponse.json({ error: "The official source record does not contain enough detail for responsible analysis." }, { status: 422 });
    }

    return NextResponse.json(result.analysis, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI analysis failed.";
    const rateLimited = message.toLowerCase().includes("rate limit");
    return NextResponse.json(
      {
        error: rateLimited
          ? "The AI provider rate limit was reached. Try again later."
          : "MarketPulse could not generate an event analysis.",
        detail: process.env.NODE_ENV === "development" ? message : undefined,
      },
      { status: rateLimited ? 429 : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function GET(request: NextRequest) {
  const eventId = new URL(request.url).searchParams.get("eventId");
  if (!eventId || eventId.length > 512) {
    return NextResponse.json({ error: "A valid event identifier is required." }, { status: 400 });
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Persistent analysis history is not configured." }, { status: 503 });
  }

  const analysis = await getStoredPublicAnalysis(eventId);
  if (!analysis) {
    return NextResponse.json({ error: "No saved analysis exists for this event." }, { status: 404 });
  }

  return NextResponse.json(analysis, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
