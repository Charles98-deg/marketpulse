import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateFeedback } from "@/lib/feedback-validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 20_000;

async function readLimitedJson(request: NextRequest): Promise<unknown> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw new Error("body_too_large");
  }
  if (!request.body) throw new Error("invalid_json");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("body_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await readLimitedJson(request);
  } catch (error) {
    if (error instanceof Error && error.message === "body_too_large") {
      return NextResponse.json({ error: "Feedback request exceeds the 20 KB limit." }, { status: 413 });
    }
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const feedback = validateFeedback(payload);
  if (!feedback) {
    return NextResponse.json({ error: "Choose a feedback category and provide a message between 5 and 4,000 characters. Rating must be 1–5." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error: authError } = await supabase.auth.getUser();
    if (authError || !data.user) {
      return NextResponse.json({ error: "Sign in to submit beta feedback." }, { status: 401 });
    }

    const { error } = await supabase.rpc("submit_beta_feedback", {
      p_category: feedback.category,
      p_rating: feedback.rating,
      p_message: feedback.message,
      p_event_id: feedback.eventId,
    });

    if (error?.message.includes("rate_limited")) {
      return NextResponse.json({ error: "Please wait one minute before submitting more feedback." }, { status: 429 });
    }
    if (error?.code === "23503") {
      return NextResponse.json({ error: "The selected event is not yet stored. Submit feedback without linking the event." }, { status: 409 });
    }
    if (error) {
      return NextResponse.json({ error: "Feedback could not be submitted." }, { status: 503 });
    }

    return NextResponse.json({ success: true }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Feedback is unavailable until Supabase is configured." }, { status: 503 });
  }
}
