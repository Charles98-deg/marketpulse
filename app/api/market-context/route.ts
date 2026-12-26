import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { fetchTreasuryYieldContext } from "@/lib/sources/treasury-yields";

export const revalidate = 21_600;

const getCachedTreasuryContext = unstable_cache(
  async () => fetchTreasuryYieldContext(),
  ["marketpulse-treasury-yield-context-v1"],
  { revalidate: 21_600 },
);

export async function GET() {
  try {
    const context = await getCachedTreasuryContext();
    return NextResponse.json({ context }, {
      headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=3600" },
    });
  } catch {
    return NextResponse.json(
      { error: "The official daily Treasury yield context is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
