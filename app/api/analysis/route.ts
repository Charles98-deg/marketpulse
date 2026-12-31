import { createHmac } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { analyzePublishedEvent, getStoredPublicAnalysis } from "@/lib/ai/gemini-analysis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type JsonBodyLimitResult =
  | { ok: true; value: unknown }
  | { ok: false; tooLarge: boolean };

async function readLimitedJson(request: NextRequest, maxBytes: number): Promise<JsonBodyLimitResult> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, tooLarge: true };
  }
  if (!request.body) return { ok: false, tooLarge: false };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, tooLarge: false };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) as unknown };
  } catch {
    return { ok: false, tooLarge: false };
  }
}

async function consumeAnalysisRateLimit(request: NextRequest): Promise<"allowed" | "limited" | "unavailable"> {
  const ingestionSecret = process.env.MARKETPULSE_INGESTION_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!ingestionSecret || !supabaseUrl || !publishableKey) return "unavailable";

  const requesterAddress =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();

  if (!requesterAddress) return "unavailable";

  try {
    const limits = [60, 86_400].map((windowSeconds) => ({
      windowSeconds,
      maxRequests: windowSeconds === 60 ? 4 : 30,
      rateKey: createHmac("sha256", ingestionSecret)
        .update(`marketpulse:analysis:${windowSeconds}:${requesterAddress}`)
        .digest("hex"),
    }));

    const response = await fetch(new URL("/functions/v1/marketpulse-ingestion", supabaseUrl), {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
        "x-marketpulse-ingestion-secret": ingestionSecret,
      },
      body: JSON.stringify({ action: "analysis_rate_limit", limits }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return "unavailable";
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || !("allowed" in payload)) return "unavailable";
    return payload.allowed === true ? "allowed" : "limited";
  } catch {
    return "unavailable";
  }
}

export async function POST(request: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI analysis is not configured. Add a server-side Gemini API key." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = await readLimitedJson(request, 2_048);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.tooLarge ? "Request body is too large." : "A valid JSON body is required." },
      { status: parsed.tooLarge ? 413 : 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const eventId = typeof parsed.value === "object" && parsed.value !== null && "eventId" in parsed.value
    ? parsed.value.eventId
    : null;
  if (typeof eventId !== "string" || eventId.length < 1 || eventId.length > 512) {
    return NextResponse.json({ error: "A valid event identifier is required." }, { status: 400 });
  }

  const rateLimit = await consumeAnalysisRateLimit(request);
  if (rateLimit === "limited") {
    return NextResponse.json(
      { error: "Analysis request limit reached. Try again later." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
    );
  }
  if (rateLimit === "unavailable") {
    return NextResponse.json(
      { error: "Analysis protection is unavailable. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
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

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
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
