import { NextResponse } from "next/server";
import { fetchBlsCalendar } from "@/lib/sources/bls-calendar";

export const runtime = "nodejs";
export const revalidate = 21_600;

export async function GET() {
  try {
    const calendar = await fetchBlsCalendar();
    return NextResponse.json(calendar, {
      headers: {
        "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=900",
      },
    });
  } catch {
    return NextResponse.json(
      {
        source: {
          publisher: "U.S. Bureau of Labor Statistics",
          status: "error",
          checkedAt: new Date().toISOString(),
        },
        error: {
          code: "BLS_CALENDAR_UNAVAILABLE",
          message: "The official BLS release calendar is temporarily unavailable.",
        },
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
