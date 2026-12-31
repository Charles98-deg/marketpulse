import { fetchBlsCalendar } from "@/lib/sources/bls-calendar";
import { fetchBlsNewsFeeds } from "@/lib/sources/bls-news";
import { fetchBeaPceNewsFeed } from "@/lib/sources/bea-news";
import { fetchFomcCalendar } from "@/lib/sources/fomc-calendar";
import { fetchStateDepartmentFeed } from "@/lib/sources/state-department";
import { fetchOfacRecentActions } from "@/lib/sources/ofac-recent-actions";
import { fetchFederalReserveFeed } from "@/lib/sources/federal-reserve";
import type {
  EventSourceStatus,
  IntelligenceEvent,
  IntelligenceFeed,
} from "@/lib/intelligence-events";

export type FeedAssembly = {
  feed: IntelligenceFeed;
  unavailable: boolean;
};

export async function assemblePrimarySourceFeed(): Promise<FeedAssembly> {
  const [blsResult, blsNewsResult, beaNewsResult, fomcResult, stateResult, ofacResult, fedResult] = await Promise.allSettled([
    fetchBlsCalendar(),
    fetchBlsNewsFeeds(),
    fetchBeaPceNewsFeed(),
    fetchFomcCalendar(),
    fetchStateDepartmentFeed(),
    fetchOfacRecentActions(),
    fetchFederalReserveFeed(),
  ]);

  const sourceResults = [
    ["BLS release calendar", blsResult],
    ["BLS news feeds", blsNewsResult],
    ["BEA Personal Income and Outlays feed", beaNewsResult],
    ["FOMC calendar", fomcResult],
    ["State Department feed", stateResult],
    ["OFAC Recent Actions", ofacResult],
    ["Federal Reserve monetary-policy feed", fedResult],
  ] as const;
  for (const [name, result] of sourceResults) {
    if (result.status === "rejected") {
      const detail = result.reason instanceof Error ? result.reason.message : String(result.reason);
      console.warn("[MarketPulse source unavailable]", name, detail);
    }
  }

  const sources: EventSourceStatus[] = [];
  const events: IntelligenceEvent[] = [];

  if (blsResult.status === "fulfilled") {
    const calendar = blsResult.value;
    sources.push({
      id: "bls-release-calendar",
      publisher: calendar.source.publisher,
      status: "available",
      checkedAt: calendar.source.checkedAt,
      message: calendar.source.mode === "snapshot"
        ? "Live BLS calendar feed unavailable; using the official schedule snapshot last verified " + calendar.source.snapshotVerifiedAt + "."
        : undefined,
    });

    for (const release of calendar.releases) {
      events.push({
        id: "bls-scheduled-" + release.id,
        sourceId: "bls-release-calendar",
        sourceRecordId: release.id,
        sourceType: "official_schedule",
        category: "Macro",
        title: release.title,
        summary: calendar.source.mode === "snapshot"
          ? "Scheduled publication listed in the official BLS schedule snapshot last verified " + calendar.source.snapshotVerifiedAt + ". The report's actual values are not included."
          : "Scheduled publication listed in the official BLS release calendar. The report's actual values are not included in this schedule record.",
        publisher: release.publisher,
        publishedAt: null,
        eventAt: release.startsAt,
        eventTimePrecision: "instant",
        receivedAt: calendar.source.checkedAt,
        state: "scheduled",
        verification: "confirmed",
        verificationReason: calendar.source.mode === "snapshot"
          ? "The date and release time appear on the Bureau of Labor Statistics' official schedule page; this is a snapshot last verified " + calendar.source.snapshotVerifiedAt + "."
          : "The scheduled release appears in the Bureau of Labor Statistics' official calendar.",
        affectedInstruments: release.affectedInstruments,
        facts: [
          "BLS lists this release for " + release.startsAt + ".",
          "This calendar record does not contain the release's actual, forecast or previous values.",
          ...(calendar.source.mode === "snapshot"
            ? ["The official schedule snapshot was last verified on " + calendar.source.snapshotVerifiedAt + "; re-check the linked publisher page before the event."]
            : []),
        ],
        interpretation: "No market interpretation has been generated. After publication, compare the official result with a timestamped consensus source and observe market response.",
        uncertainty: [
          "No consensus forecast or provider is attached.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
          ...(calendar.source.mode === "snapshot"
            ? ["The live BLS calendar feed is currently unavailable; verify the schedule against the linked official page before the release."]
            : []),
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

  if (blsNewsResult.status === "fulfilled") {
    const news = blsNewsResult.value;
    sources.push(...news.sources);

    for (const announcement of news.announcements) {
      const receivedAt = news.sources.find((source) => source.id === announcement.sourceId)?.checkedAt
        ?? announcement.publishedAt;

      events.push({
        id: announcement.id,
        sourceId: announcement.sourceId,
        sourceRecordId: announcement.sourceRecordId,
        sourceType: "official_announcement",
        category: "Macro",
        title: announcement.title,
        summary: announcement.summary,
        publisher: announcement.publisher,
        publishedAt: announcement.publishedAt,
        eventAt: null,
        eventTimePrecision: null,
        receivedAt,
        state: "published",
        verification: "confirmed",
        verificationReason: "This release appears in the official U.S. Bureau of Labor Statistics Atom feed.",
        affectedInstruments: announcement.affectedInstruments,
        facts: [
          announcement.summary,
          "Publisher timestamp: " + announcement.publishedAt,
        ],
        interpretation: "This is a published primary-source economic release. MarketPulse has not yet verified a market reaction or attached a consensus forecast.",
        uncertainty: [
          "No attributed market consensus or forecast provider is attached to this release record.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        sourceUrl: announcement.sourceUrl,
        isIllustrative: false,
      });
    }
  } else {
    sources.push(
      {
        id: "bls-cpi-atom",
        publisher: "U.S. Bureau of Labor Statistics — Consumer Price Index",
        status: "unavailable",
        checkedAt: null,
        message: "The official BLS CPI news release feed could not be retrieved.",
      },
      {
        id: "bls-employment-atom",
        publisher: "U.S. Bureau of Labor Statistics — Employment Situation",
        status: "unavailable",
        checkedAt: null,
        message: "The official BLS Employment Situation news release feed could not be retrieved.",
      },
    );
  }

  if (beaNewsResult.status === "fulfilled") {
    const beaNews = beaNewsResult.value;
    sources.push(beaNews.source);

    for (const announcement of beaNews.announcements) {
      const receivedAt = beaNews.source.checkedAt ?? announcement.publishedAt;
      const facts = [
        announcement.summary,
        "Reference period: " + announcement.period,
      ];

      if (announcement.personalIncomePercentChange) {
        facts.push(
          "Personal income monthly change: " +
          announcement.personalIncomePercentChange +
          (announcement.changeUnit === "PCT" ? "%" : " " + (announcement.changeUnit ?? "")),
        );
      }
      if (announcement.previousIncomePercentChange && announcement.previousPeriod) {
        facts.push(
          "Previous personal income change (" + announcement.previousPeriod + "): " +
          announcement.previousIncomePercentChange +
          (announcement.changeUnit === "PCT" ? "%" : " " + (announcement.changeUnit ?? "")),
        );
      }
      if (announcement.pceSpendingPercentChange) {
        facts.push(
          "Personal consumption expenditures monthly change: " +
          announcement.pceSpendingPercentChange + "%",
        );
      }
      if (announcement.pceSpendingAmountBillions && announcement.unitsOfMeasure === "BLN$") {
        facts.push(
          "Change in personal consumption expenditures: $" +
          announcement.pceSpendingAmountBillions + " billion.",
        );
      }
      if (announcement.nextReleaseDate) {
        facts.push("BEA lists the next Personal Income and Outlays release as " + announcement.nextReleaseDate + ".");
      }
      facts.push("The RSS record does not provide the headline or core PCE price index inflation rates.");

      events.push({
        id: announcement.id,
        sourceId: announcement.sourceId,
        sourceRecordId: announcement.sourceRecordId,
        sourceType: "official_announcement",
        category: "Macro",
        title: announcement.title,
        summary: announcement.summary,
        publisher: announcement.publisher,
        publishedAt: announcement.publishedAt,
        eventAt: null,
        eventTimePrecision: null,
        receivedAt,
        state: "published",
        verification: "confirmed",
        verificationReason: "This release appears in the official U.S. Bureau of Economic Analysis news RSS feed.",
        affectedInstruments: announcement.affectedInstruments,
        facts,
        interpretation: "This is a published primary-source Personal Income and Outlays release. The RSS data includes income and spending changes but not the headline or core PCE price index rates.",
        uncertainty: [
          "Headline and core PCE price index rates are not included in this RSS item; use the separate BEA PCE price-index dataset.",
          "No attributed market consensus or forecast provider is attached.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        sourceUrl: announcement.sourceUrl,
        isIllustrative: false,
      });
    }
  } else {
    sources.push({
      id: "bea-personal-income-rss",
      publisher: "U.S. Bureau of Economic Analysis — Personal Income and Outlays",
      status: "unavailable",
      checkedAt: null,
      message: "The official BEA Personal Income and Outlays RSS feed could not be retrieved.",
    });
  }

  if (fomcResult.status === "fulfilled") {
    const calendar = fomcResult.value;
    sources.push({
      id: calendar.source.id,
      publisher: calendar.source.publisher,
      status: "available",
      checkedAt: calendar.source.checkedAt,
    });
    events.push(...calendar.meetings);
  } else {
    sources.push({
      id: "federal-reserve-fomc-calendar",
      publisher: "Board of Governors of the Federal Reserve System — FOMC",
      status: "unavailable",
      checkedAt: null,
      message: "The official FOMC meeting calendar could not be retrieved.",
    });
  }

  if (stateResult.status === "fulfilled") {
    const stateFeed = stateResult.value;
    sources.push({
      id: stateFeed.source.id,
      publisher: stateFeed.source.publisher,
      status: "available",
      checkedAt: stateFeed.source.checkedAt,
    });

    for (const release of stateFeed.releases) {
      const facts = [
        release.summary,
        "Publisher timestamp: " + release.publishedAt,
      ];
      if (release.documentType) facts.push("Document type: " + release.documentType);
      if (release.location) facts.push("Location stated by publisher: " + release.location);

      events.push({
        id: release.id,
        sourceId: release.sourceId,
        sourceRecordId: release.sourceRecordId,
        sourceType: "official_announcement",
        category: "Geopolitics",
        title: release.title,
        summary: release.summary,
        publisher: release.publisher,
        publishedAt: release.publishedAt,
        eventAt: null,
        eventTimePrecision: null,
        receivedAt: stateFeed.source.checkedAt,
        state: "published",
        verification: "confirmed",
        verificationReason: "This publication appears in the official U.S. Department of State RSS feed. This confirms publication, not independent corroboration of every underlying claim.",
        affectedInstruments: release.affectedInstruments,
        facts,
        interpretation: "This is an official U.S. foreign-policy publication. The underlying claims and any market consequences have not been independently corroborated by this source alone.",
        uncertainty: [
          "Official publication does not independently establish every underlying factual claim.",
          "No independent corroborating publisher or primary operational evidence is attached.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        sourceUrl: release.sourceUrl,
        isIllustrative: false,
      });
    }
  } else {
    sources.push({
      id: "state-department-press-rss",
      publisher: "U.S. Department of State",
      status: "unavailable",
      checkedAt: null,
      message: "The official State Department press release feed could not be retrieved.",
    });
  }

  if (ofacResult.status === "fulfilled") {
    const ofacFeed = ofacResult.value;
    sources.push({
      id: ofacFeed.source.id,
      publisher: ofacFeed.source.publisher,
      status: "available",
      checkedAt: ofacFeed.source.checkedAt,
    });

    for (const action of ofacFeed.actions) {
      events.push({
        id: action.id,
        sourceId: action.sourceId,
        sourceRecordId: action.sourceRecordId,
        sourceType: "official_announcement",
        category: "Geopolitics",
        title: action.title,
        summary: action.summary,
        publisher: action.publisher,
        publishedAt: null,
        eventAt: action.eventDate,
        eventTimePrecision: "date_only",
        receivedAt: action.receivedAt,
        state: "published",
        verification: "confirmed",
        verificationReason: "The headline and date appear in the official OFAC Recent Actions index. The full notice text has not been retrieved into this record.",
        affectedInstruments: action.affectedInstruments,
        facts: [
          "OFAC listing date: " + action.eventDate + ".",
          "OFAC category: " + action.categoryLabel + ".",
          "The official index provides the headline and date; full notice details are not attached.",
        ],
        interpretation: "This is an official OFAC listing headline. No substantive interpretation is generated until the full notice text is available.",
        uncertainty: [
          "The full sanctions notice has not been retrieved; the headline alone is insufficient for reliable interpretation.",
          "The underlying designations, entities, licenses or removals are not detailed in this record.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        analysisEligible: false,
        analysisUnavailableReason: "The index supplies only a headline and date. MarketPulse can retrieve official notice context on demand; individual sanctions-list personal identifiers are excluded from AI input.",
        sourceUrl: action.sourceUrl,
        isIllustrative: false,
      });
    }
  } else {
    sources.push({
      id: "ofac-recent-actions",
      publisher: "U.S. Department of the Treasury — Office of Foreign Assets Control",
      status: "unavailable",
      checkedAt: null,
      message: "The official OFAC Recent Actions index could not be retrieved.",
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
        sourceRecordId: announcement.id,
        sourceType: "official_announcement",
        category: "Central banks",
        title: announcement.title,
        summary: announcement.summary,
        publisher: announcement.publisher,
        publishedAt: announcement.publishedAt,
        eventAt: null,
        eventTimePrecision: null,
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

  events.sort((a, b) => {
    const aTime = a.eventAt ?? a.publishedAt ?? "";
    const bTime = b.eventAt ?? b.publishedAt ?? "";
    return bTime.localeCompare(aTime);
  });

  return {
    unavailable: sources.every((source) => source.status === "unavailable"),
    feed: {
      fetchedAt: new Date().toISOString(),
      partial: sources.some((source) => source.status === "unavailable"),
      events,
      sources,
    },
  };
}
