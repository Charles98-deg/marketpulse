import { NextResponse } from "next/server";
import { fetchBlsCalendar } from "@/lib/sources/bls-calendar";
import { fetchFederalReserveFeed } from "@/lib/sources/federal-reserve";
import type { IntelligenceEvent, IntelligenceFeed, EventSourceStatus } from "@/lib/intelligence-events";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 900;

export async function GET() {
  const [blsResult, fedResult] = await Promise.allSettled([
    fetchBlsCalendar(),
    fetchFederalReserveFeed(),
  ]);

  const sources: EventSourceStatus[] = [];
  const events: IntelligenceEvent[] = [];

  if (blsResult.status === "fulfilled") {
    const calendar = blsResult.value;
    sources.push({
      id: "bls-release-calendar",
      publisher: calendar.source.publisher,
      status: "available",
      checkedAt: calendar.source.checkedAt,
    });

    for (const release of calendar.releases) {
      events.push({
        id: "bls-scheduled-" + release.id,
        sourceId: "bls-release-calendar",
        sourceType: "official_schedule",
        category: "Macro",
        title: release.title,
        summary: "Scheduled publication listed in the official BLS release calendar. The report's actual values are not included in this schedule record.",
        publisher: release.publisher,
        publishedAt: null,
        eventAt: release.startsAt,
        receivedAt: calendar.source.checkedAt,
        state: "scheduled",
        verification: "confirmed",
        verificationReason: "The scheduled release appears in the Bureau of Labor Statistics' official calendar.",
        affectedInstruments: release.affectedInstruments,
        facts: [
          "BLS lists this release for " + release.startsAt + ".",
          "This calendar record does not contain the release's actual, forecast or previous values.",
        ],
        interpretation: "No market interpretation has been generated. After publication, compare the official result with a timestamped consensus source and observe market response.",
        uncertainty: [
          "No consensus forecast or provider is attached.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        sourceUrl: release.sourceUrl,
        isIllustrative: false,
      });
    }
  } else {
    sources.push({
      id: "bls-release-calendar",
      publisher: "U.S. Bureau of Labor Statistics",
      status: "unavailable",
      checkedAt: null,
      message: "The official BLS release calendar could not be retrieved.",
    });
  }

  if (fedResult.status === "fulfilled") {
    const feed = fedResult.value;
    sources.push({
      id: feed.source.id,
      publisher: feed.source.publisher,
      status: "available",
      checkedAt: feed.source.checkedAt,
    });

    for (const announcement of feed.announcements) {
      events.push({
        id: "fed-" + announcement.id,
        sourceId: feed.source.id,
        sourceType: "official_announcement",
        category: "Central banks",
        title: announcement.title,
        summary: announcement.summary,
        publisher: announcement.publisher,
        publishedAt: announcement.publishedAt,
        eventAt: null,
        receivedAt: announcement.receivedAt,
        state: "published",
        verification: "confirmed",
        verificationReason: announcement.verificationReason,
        affectedInstruments: announcement.affectedInstruments,
        facts: [
          announcement.summary || announcement.title,
          "Publisher timestamp: " + announcement.publishedAt,
        ],
        interpretation: "This is an official Federal Reserve publication. MarketPulse has not yet generated an AI interpretation or verified a market reaction to this item.",
        uncertainty: [
          "The RSS item is a headline and summary, not a substitute for reviewing the full original publication.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        sourceUrl: announcement.sourceUrl,
        isIllustrative: false,
      });
    }
  } else {
    sources.push({
      id: "federal-reserve-monetary-policy-rss",
      publisher: "Board of Governors of the Federal Reserve System",
      status: "unavailable",
      checkedAt: null,
      message: "The official Federal Reserve monetary-policy feed could not be retrieved.",
    });
  }

  if (sources.every((source) => source.status === "unavailable")) {
    return NextResponse.json(
      {
        fetchedAt: new Date().toISOString(),
        partial: true,
        events: [],
        sources,
        error: {
          code: "EVENT_SOURCES_UNAVAILABLE",
          message: "No primary event sources are currently available.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  events.sort((a, b) => {
    const aTime = a.eventAt ?? a.publishedAt ?? "";
    const bTime = b.eventAt ?? b.publishedAt ?? "";
    return bTime.localeCompare(aTime);
  });

  const response: IntelligenceFeed = {
    fetchedAt: new Date().toISOString(),
    partial: sources.some((source) => source.status === "unavailable"),
    events,
    sources,
  };

  return NextResponse.json(response, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=300",
    },
  });
}
