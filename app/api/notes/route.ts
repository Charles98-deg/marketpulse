import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isValidResearchEventId, validateResearchNote } from "@/lib/notes-validation";

export const dynamic = "force-dynamic";

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { supabase, user: data.user };
}

export async function GET(request: NextRequest) {
  const eventId = new URL(request.url).searchParams.get("eventId");
  if (!isValidResearchEventId(eventId)) {
    return NextResponse.json({ error: "A valid event identifier is required." }, { status: 400 });
  }

  try {
    const auth = await getAuthenticatedClient();
    if (!auth) return NextResponse.json({ error: "Sign in to view your research notes." }, { status: 401 });

    const { data, error } = await auth.supabase
      .from("research_notes")
      .select("id,event_id,title,body,created_at,updated_at")
      .eq("event_id", eventId)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Research notes could not be loaded." }, { status: 503 });
    }

    return NextResponse.json({ note: data ?? null }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Research notes are unavailable until Supabase is configured." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 40_000) {
    return NextResponse.json({ error: "Research note request exceeds the 40 KB limit." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const noteInput = validateResearchNote(payload);
  if (!noteInput) {
    return NextResponse.json({ error: "A valid event identifier, title up to 160 characters and note body up to 8,000 characters are required." }, { status: 400 });
  }

  const { eventId, title, body: noteBody } = noteInput;

  try {
    const auth = await getAuthenticatedClient();
    if (!auth) return NextResponse.json({ error: "Sign in to save a research note." }, { status: 401 });

    const { data, error } = await auth.supabase
      .from("research_notes")
      .upsert({
        user_id: auth.user.id,
        event_id: eventId,
        title,
        body: noteBody,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,event_id" })
      .select("id,event_id,title,body,created_at,updated_at")
      .single();

    if (error?.code === "23503") {
      return NextResponse.json({ error: "This event has not reached the saved event database yet. Try again after the next source sync." }, { status: 409 });
    }
    if (error || !data) {
      return NextResponse.json({ error: "The research note could not be saved." }, { status: 503 });
    }

    return NextResponse.json({ note: data }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Research notes are unavailable until Supabase is configured." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const eventId = new URL(request.url).searchParams.get("eventId");
  if (!isValidResearchEventId(eventId)) {
    return NextResponse.json({ error: "A valid event identifier is required." }, { status: 400 });
  }

  try {
    const auth = await getAuthenticatedClient();
    if (!auth) return NextResponse.json({ error: "Sign in to delete a research note." }, { status: 401 });

    const { error } = await auth.supabase
      .from("research_notes")
      .delete()
      .eq("event_id", eventId)
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json({ error: "The research note could not be deleted." }, { status: 503 });
    }

    return NextResponse.json({ success: true }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Research notes are unavailable until Supabase is configured." }, { status: 503 });
  }
}
