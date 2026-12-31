import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function DELETE(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Confirmation is required." }, { status: 400 });
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    (payload as Record<string, unknown>).confirmation !== "DELETE"
  ) {
    return NextResponse.json({ error: "Type DELETE to confirm account removal." }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const ingestionSecret = process.env.MARKETPULSE_INGESTION_SECRET;
  if (!supabaseUrl || !publishableKey || !ingestionSecret) {
    return NextResponse.json({ error: "Account deletion is temporarily unavailable." }, { status: 503 });
  }

  try {
    const supabase = await createClient();
    const { data, error: authError } = await supabase.auth.getUser();
    if (authError || !data.user) {
      return NextResponse.json({ error: "Sign in again before deleting your account." }, { status: 401 });
    }

    const response = await fetch(new URL("/functions/v1/marketpulse-ingestion", supabaseUrl), {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
        "x-marketpulse-ingestion-secret": ingestionSecret,
      },
      body: JSON.stringify({ action: "delete_account", userId: data.user.id }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok || !result || typeof result !== "object" || !("deleted" in result) || result.deleted !== true) {
      return NextResponse.json(
        { error: "The account could not be deleted. Contact support if the problem continues." },
        { status: 503 },
      );
    }

    await supabase.auth.signOut().catch(() => undefined);
    return NextResponse.json({ success: true }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Account deletion is temporarily unavailable." }, { status: 503 });
  }
}
