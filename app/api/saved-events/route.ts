import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function privateJson(body: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "private, no-store");
  return NextResponse.json(body, { ...init, headers });
}

async function getUserClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  return { supabase, userId };
}

export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({ enabled: false, eventIds: [] }, { status: 503 });
  }

  const { supabase, userId } = await getUserClient();
  if (!userId) {
    return NextResponse.json({ enabled: true, error: "Sign in to access saved events." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("saved_events")
    .select("event_id,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Saved events could not be loaded." }, { status: 500 });
  }

  const eventIds = (data ?? []).map((item) => item.event_id);
  let savedEvents: Array<{
    id: string;
    title: string;
    category: string;
    publisher: string;
    source_url: string;
    published_at: string | null;
    event_at: string | null;
    createdAt: string;
  }> = [];

  if (eventIds.length > 0) {
    const { data: eventRows, error: eventError } = await supabase
      .from("events")
      .select("id,title,category,publisher,source_url,published_at,event_at")
      .in("id", eventIds);

    if (eventError) {
      return NextResponse.json({ error: "Saved event details could not be loaded." }, { status: 500 });
    }

    const createdAtById = new Map((data ?? []).map((item) => [item.event_id, item.created_at]));
    savedEvents = (eventRows ?? []).map((event) => ({
      ...event,
      createdAt: createdAtById.get(event.id) ?? "",
    }));
  }

  return NextResponse.json({
    enabled: true,
    eventIds,
    savedCount: data?.length ?? 0,
    savedEvents,
  });
}

export async function POST(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({ error: "Account storage is not configured." }, { status: 503 });
  }
  const { supabase, userId } = await getUserClient();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to save events." }, { status: 401 });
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

  const { error } = await supabase
    .from("saved_events")
    .upsert(
      { user_id: userId, event_id: eventId },
      { onConflict: "user_id,event_id", ignoreDuplicates: true },
    );

  if (error?.code === "23503") {
    return NextResponse.json(
      { error: "This event has not been persisted yet. Try again after the next ingestion run." },
      { status: 409 },
    );
  }
  if (error) {
    return NextResponse.json({ error: "The event could not be saved." }, { status: 500 });
  }

  return NextResponse.json({ status: "saved", eventId });
}

export async function DELETE(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({ error: "Account storage is not configured." }, { status: 503 });
  }
  const { supabase, userId } = await getUserClient();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to manage saved events." }, { status: 401 });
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

  const { error } = await supabase
    .from("saved_events")
    .delete()
    .eq("user_id", userId)
    .eq("event_id", eventId);

  if (error) {
    return NextResponse.json({ error: "The event could not be removed." }, { status: 500 });
  }

  return NextResponse.json({ status: "removed", eventId });
}
