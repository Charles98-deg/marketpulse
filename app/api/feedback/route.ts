import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateFeedback } from "@/lib/feedback-validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 20_000) {
    return NextResponse.json({ error: "Feedback request exceeds the 20 KB limit." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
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

    const { error } = await supabase.from("beta_feedback").insert({
      user_id: data.user.id,
      event_id: feedback.eventId,
      category: feedback.category,
      rating: feedback.rating,
      message: feedback.message,
    });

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
