export const FOMC_CALENDAR_SOURCE = {
  id: "federal-reserve-fomc-calendar",
  publisher: "Board of Governors of the Federal Reserve System — FOMC",
  url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
  cacheSeconds: 3600,
} as const;

const monthNumbers: Record<string, string> = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
};

export type FomcMeeting = {
  id: string;
  sourceId: string;
  sourceRecordId: string;
  sourceType: "official_schedule";
  category: "Central banks";
  title: string;
  summary: string;
  publisher: string;
  publishedAt: null;
  eventAt: string;
  eventTimePrecision: "date_only";
  receivedAt: string;
  state: "scheduled";
  verification: "developing";
  verificationReason: string;
  affectedInstruments: string[];
  facts: string[];
  interpretation: string;
  uncertainty: string[];
  sourceUrl: string;
  isIllustrative: false;
};

export type FomcCalendarResult = {
  source: {
    id: string;
    publisher: string;
    status: "available";
    checkedAt: string;
  };
  meetings: FomcMeeting[];
};

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim();
}

function stripTags(value: string): string {
  return decodeHtml(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " "));
}

export function parseFomcCalendar(
  html: string,
  checkedAt = new Date(),
): FomcMeeting[] {
  if (html.length > 3_000_000 || !html.includes("fomc-meeting__month")) {
    throw new Error("Federal Reserve FOMC calendar response is not valid.");
  }

  const today = checkedAt.toISOString().slice(0, 10);
  const yearHeadings = [...html.matchAll(/<h4[^>]*>\s*<a[^>]*>(\d{4})\s+FOMC Meetings<\/a>\s*<\/h4>/gi)];
  const meetings: FomcMeeting[] = [];

  for (const heading of yearHeadings) {
    const year = Number(heading[1]);
    const sectionStart = (heading.index ?? 0) + heading[0].length;
    const sectionEnd = html.indexOf('<div class="panel-footer">', sectionStart);
    const section = html.slice(sectionStart, sectionEnd >= 0 ? sectionEnd : html.length);
    const rowPattern = /<div[^>]*class="[^"]*fomc-meeting__month[^"]*"[^>]*>\s*<strong>([^<]+)<\/strong>[\s\S]*?<div[^>]*class="[^"]*fomc-meeting__date[^"]*"[^>]*>([^<]+)<\/div>/gi;

    for (const match of section.matchAll(rowPattern)) {
      const monthName = stripTags(match[1]).toLowerCase();
      const month = monthNumbers[monthName];
      const dateText = stripTags(match[2]);
      const dayMatch = /^(\d{1,2})\s*-\s*(\d{1,2})(\*)?$/.exec(dateText);
      if (!month || !dayMatch) continue;

      const startDay = Number(dayMatch[1]);
      const endDay = Number(dayMatch[2]);
      if (
        startDay < 1 || startDay > 31 ||
        endDay < startDay || endDay > 31
      ) continue;

      const dateOnly = year + "-" + month + "-" + String(startDay).padStart(2, "0");
      if (dateOnly < today) continue;

      const dateRange = String(startDay) + "–" + String(endDay) + " " +
        monthName.charAt(0).toUpperCase() + monthName.slice(1) + " " + year;
      const isSep = Boolean(dayMatch[3]);
      const recordId = "fomc-" + year + "-" + month + "-" +
        String(startDay).padStart(2, "0") + "-" + String(endDay).padStart(2, "0");

      meetings.push({
        id: recordId,
        sourceId: FOMC_CALENDAR_SOURCE.id,
        sourceRecordId: recordId,
        sourceType: "official_schedule",
        category: "Central banks",
        title: "FOMC meeting · " + dateRange,
        summary: "The Federal Reserve lists a two-day FOMC meeting for " + dateRange +
          ". The calendar does not specify a statement publication time.",
        publisher: FOMC_CALENDAR_SOURCE.publisher,
        publishedAt: null,
        eventAt: dateOnly,
        eventTimePrecision: "date_only",
        receivedAt: checkedAt.toISOString(),
        state: "scheduled",
        verification: "developing",
        verificationReason: "The official Federal Reserve calendar lists this future meeting but states that future meeting dates are tentative until confirmed at the preceding meeting.",
        affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
        facts: [
          "Official meeting dates: " + dateRange + ".",
          "The date is a calendar date only; no exact meeting start or statement publication time is supplied.",
          ...(isSep ? ["The meeting is marked as associated with a Summary of Economic Projections."] : []),
          "The Federal Reserve notes that future meeting dates are tentative until confirmed at the preceding meeting.",
        ],
        interpretation: "No policy decision or market interpretation exists before the meeting. Review the official statement and press conference when published.",
        uncertainty: [
          "Future meeting dates are tentative and may be confirmed or changed.",
          "The calendar does not provide an exact start time or statement publication time.",
          "No market-price, yield, dollar-index or volatility observations are connected.",
        ],
        sourceUrl: FOMC_CALENDAR_SOURCE.url,
        isIllustrative: false,
      });
    }
  }

  return meetings.sort((a, b) => a.eventAt.localeCompare(b.eventAt));
}

export async function fetchFomcCalendar(): Promise<FomcCalendarResult> {
  const response = await fetch(FOMC_CALENDAR_SOURCE.url, {
    headers: { Accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error("FOMC calendar request failed with HTTP " + response.status + ".");
  }

  const html = await response.text();
  const checkedAt = new Date();
  const meetings = parseFomcCalendar(html, checkedAt);
  if (meetings.length === 0) throw new Error("No future FOMC meetings could be parsed.");

  return {
    source: {
      id: FOMC_CALENDAR_SOURCE.id,
      publisher: FOMC_CALENDAR_SOURCE.publisher,
      status: "available",
      checkedAt: checkedAt.toISOString(),
    },
    meetings,
  };
}
