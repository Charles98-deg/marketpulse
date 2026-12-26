import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowedSymbols = ["NAS100", "US30", "US500", "XAUUSD"] as const;
type Instrument = (typeof allowedSymbols)[number];

function privateJson(body: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "private, no-store");
  return NextResponse.json(body, { ...init, headers });
}

function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  return { supabase, userId, error };
}

async function getOrCreateMainWatchlist(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const existing = await supabase
    .from("watchlists")
    .select("id")
    .eq("user_id", userId)
    .eq("name", "Main watchlist")
    .maybeSingle();

  if (existing.error) throw existing.error;
  if (existing.data) return existing.data.id;

  const created = await supabase
    .from("watchlists")
    .insert({ user_id: userId, name: "Main watchlist" })
    .select("id")
    .single();

  if (created.error) throw created.error;
  return created.data.id;
}

export async function GET() {
  if (!isSupabaseConfigured()) return privateJson({ error: "Account storage is not configured." }, { status: 503 });
  const { supabase, userId } = await getAuthenticatedClient();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to access your watchlist." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("watchlists")
    .select("id,name,watchlist_instruments(symbol)")
    .eq("user_id", userId)
    .eq("name", "Main watchlist")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Your watchlist could not be loaded." }, { status: 500 });
  }

  const symbols = data?.watchlist_instruments
    .map((item) => item.symbol)
    .filter((symbol): symbol is Instrument => allowedSymbols.includes(symbol as Instrument)) ?? [];

  return NextResponse.json({
    watchlistId: data?.id ?? null,
    name: data?.name ?? "Main watchlist",
    symbols,
  });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return privateJson({ error: "Account storage is not configured." }, { status: 503 });
  const { supabase, userId } = await getAuthenticatedClient();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to update your watchlist." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON body is required." }, { status: 400 });
  }

  const symbol = typeof body === "object" && body !== null && "symbol" in body
    ? body.symbol
    : null;
  if (typeof symbol !== "string" || !allowedSymbols.includes(symbol as Instrument)) {
    return NextResponse.json({ error: "Choose a supported MarketPulse instrument." }, { status: 400 });
  }

  try {
    const watchlistId = await getOrCreateMainWatchlist(supabase, userId);
    const { error } = await supabase
      .from("watchlist_instruments")
      .upsert(
        { watchlist_id: watchlistId, symbol },
        { onConflict: "watchlist_id,symbol", ignoreDuplicates: true },
      );
    if (error) throw error;
    return NextResponse.json({ status: "saved", symbol });
  } catch {
    return NextResponse.json({ error: "The instrument could not be added." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) return privateJson({ error: "Account storage is not configured." }, { status: 503 });
  const { supabase, userId } = await getAuthenticatedClient();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to update your watchlist." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON body is required." }, { status: 400 });
  }

  const symbol = typeof body === "object" && body !== null && "symbol" in body
    ? body.symbol
    : null;
  if (typeof symbol !== "string" || !allowedSymbols.includes(symbol as Instrument)) {
    return NextResponse.json({ error: "Choose a supported MarketPulse instrument." }, { status: 400 });
  }

  const { data: watchlist, error: watchlistError } = await supabase
    .from("watchlists")
    .select("id")
    .eq("user_id", userId)
    .eq("name", "Main watchlist")
    .maybeSingle();

  if (watchlistError) {
    return NextResponse.json({ error: "Your watchlist could not be loaded." }, { status: 500 });
  }
  if (!watchlist) return NextResponse.json({ status: "removed", symbol });

  const { error } = await supabase
    .from("watchlist_instruments")
    .delete()
    .eq("watchlist_id", watchlist.id)
    .eq("symbol", symbol);

  if (error) {
    return NextResponse.json({ error: "The instrument could not be removed." }, { status: 500 });
  }

  return NextResponse.json({ status: "removed", symbol });
}
