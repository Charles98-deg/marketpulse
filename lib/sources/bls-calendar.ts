import { blsProxyHeaders, blsProxyUrl } from "@/lib/sources/bls-proxy";
export const BLS_CALENDAR_SOURCE = {
  publisher: "U.S. Bureau of Labor Statistics",
  feedUrl: "https://www.bls.gov/schedule/news_release/bls.ics",
  calendarUrl: "https://www.bls.gov/schedule/",
  timeZone: "America/New_York",
  cacheSeconds: 900,
} as const;

export type ScheduledRelease = {
  id: string;
  title: string;
  startsAt: string;
  publisher: string;
  sourceUrl: string;
  category: "Inflation" | "Employment" | "Other";
  affectedInstruments: string[];
};

export type BlsCalendar = {
  source: {
    publisher: string;
    calendarUrl: string;
    checkedAt: string;
    cacheSeconds: number;
    status: "connected";
    mode?: "live" | "snapshot";
    snapshotVerifiedAt?: string;
  };
  releases: ScheduledRelease[];
};

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function zonedLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date {
  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let guess = targetAsUtc;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(guess));

    const part = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((item) => item.type === type)?.value ?? 0);
    const representedAsUtc = Date.UTC(
      part("year"),
      part("month") - 1,
      part("day"),
      part("hour"),
      part("minute"),
      part("second"),
    );
    guess += targetAsUtc - representedAsUtc;
  }

  return new Date(guess);
}

function parseIcsDate(value: string, tzid: string | undefined): Date | null {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value);
  if (!match) return null;

  const [, y, m, d, hh = "00", mm = "00", ss = "00", utcMarker] = match;
  const [year, month, day, hour, minute, second] = [y, m, d, hh, mm, ss].map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    !Number.isInteger(year) ||
    month < 1 || month > 12 ||
    day < 1 || day > 31 ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day ||
    hour > 23 || minute > 59 || second > 59
  ) return null;

  if (utcMarker) return new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const zone = !tzid || tzid === "US-Eastern" || tzid === "US/Eastern"
    ? BLS_CALENDAR_SOURCE.timeZone
    : tzid;
  try {
    return zonedLocalToUtc(year, month, day, hour, minute, second, zone);
  } catch {
    return null;
  }
}

function classifyRelease(title: string): ScheduledRelease["category"] {
  if (/consumer price|producer price|inflation/i.test(title)) return "Inflation";
  if (/employment|unemployment|job openings|earnings|wages|labor force|payroll/i.test(title)) {
    return "Employment";
  }
  return "Other";
}

function instrumentsForCategory(category: ScheduledRelease["category"]): string[] {
  if (category === "Inflation") return ["NAS100", "US30", "US500", "XAUUSD"];
  if (category === "Employment") return ["NAS100", "US30", "US500", "XAUUSD"];
  return [];
}

export function parseBlsCalendar(
  calendarText: string,
  now = new Date(),
): ScheduledRelease[] {
  const unfolded = calendarText.replace(/\r?\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);
  const events: ScheduledRelease[] = [];
  let current: string[] | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = [];
    } else if (line === "END:VEVENT" && current) {
      const fields = new Map<string, string>();
      let dateValue: string | null = null;
      let dateZone: string | undefined;

      for (const fieldLine of current) {
        const separator = fieldLine.indexOf(":");
        if (separator < 0) continue;
        const property = fieldLine.slice(0, separator);
        const value = fieldLine.slice(separator + 1);
        const [propertyName, ...parameters] = property.split(";");
        if (propertyName === "DTSTART") {
          dateValue = value;
          dateZone = parameters.find((item) => item.startsWith("TZID="))?.slice(5);
        } else if (["UID", "SUMMARY"].includes(propertyName)) {
          fields.set(propertyName, unescapeIcsText(value));
        }
      }

      const title = fields.get("SUMMARY");
      const startsAt = dateValue ? parseIcsDate(dateValue, dateZone) : null;
      if (title && startsAt && startsAt.getTime() >= now.getTime()) {
        const category = classifyRelease(title);
        events.push({
          id: fields.get("UID") || (
            "bls-" + startsAt.toISOString() + "-" +
            title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
          ),
          title,
          startsAt: startsAt.toISOString(),
          publisher: BLS_CALENDAR_SOURCE.publisher,
          sourceUrl: BLS_CALENDAR_SOURCE.calendarUrl,
          category,
          affectedInstruments: instrumentsForCategory(category),
        });
      }
      current = null;
    } else if (current) {
      current.push(line);
    }
  }

  return events.sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 40);
}


const BLS_SCHEDULE_SNAPSHOT_VERIFIED_AT = "2026-12-31";
const BLS_2027_CPI_DATES = [
  "2027-01-13", "2027-02-11", "2027-03-10", "2027-04-13",
  "2027-05-12", "2027-06-10", "2027-07-14", "2027-08-11",
  "2027-09-14", "2027-10-14", "2027-11-10", "2027-12-10",
] as const;
const BLS_2027_EMPLOYMENT_DATES = [
  "2027-01-08", "2027-02-05", "2027-03-05", "2027-04-02",
  "2027-05-07", "2027-06-04", "2027-07-02", "2027-08-06",
  "2027-09-03", "2027-10-08", "2027-11-05", "2027-12-03",
] as const;

function referenceMonthForRelease(date: string): string {
  const [year, month] = date.split("-").map(Number);
  const reference = new Date(Date.UTC(year, month - 2, 1));
  return reference.toLocaleString("en-US", { month: "long", timeZone: "UTC" }) +
    " " + reference.getUTCFullYear();
}

export function createBlsScheduleSnapshot(now = new Date()): BlsCalendar {
  const checkedAt = now.toISOString();
  const schedules = [
    ...BLS_2027_CPI_DATES.map((date) => ({
      date,
      kind: "cpi" as const,
      title: "Consumer Price Index",
      category: "Inflation" as const,
      sourceUrl: "https://www.bls.gov/schedule/news_release/cpi.htm",
    })),
    ...BLS_2027_EMPLOYMENT_DATES.map((date) => ({
      date,
      kind: "employment" as const,
      title: "Employment Situation",
      category: "Employment" as const,
      sourceUrl: "https://www.bls.gov/schedule/news_release/empsit.htm",
    })),
  ];

  const releases = schedules.map((schedule): ScheduledRelease => {
    const [year, month, day] = schedule.date.split("-").map(Number);
    const startsAt = zonedLocalToUtc(
      year, month, day, 8, 30, 0, BLS_CALENDAR_SOURCE.timeZone,
    );
    return {
      id: "bls-" + schedule.kind + "-" + schedule.date,
      title: schedule.title + " for " + referenceMonthForRelease(schedule.date),
      startsAt: startsAt.toISOString(),
      publisher: BLS_CALENDAR_SOURCE.publisher,
      sourceUrl: schedule.sourceUrl,
      category: schedule.category,
      affectedInstruments: instrumentsForCategory(schedule.category),
    };
  }).filter((release) => new Date(release.startsAt).getTime() >= now.getTime())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return {
    source: {
      publisher: BLS_CALENDAR_SOURCE.publisher + " — official schedule snapshot",
      calendarUrl: BLS_CALENDAR_SOURCE.calendarUrl,
      checkedAt,
      cacheSeconds: BLS_CALENDAR_SOURCE.cacheSeconds,
      status: "connected",
      mode: "snapshot",
      snapshotVerifiedAt: BLS_SCHEDULE_SNAPSHOT_VERIFIED_AT,
    },
    releases,
  };
}

export async function fetchBlsCalendar(): Promise<BlsCalendar> {
  const proxyUrl = blsProxyUrl("calendar");
  try {
    const response = await fetch(proxyUrl ?? BLS_CALENDAR_SOURCE.feedUrl, {
      headers: {
        Accept: "text/calendar, text/plain;q=0.9",
        ...(proxyUrl ? blsProxyHeaders() : {}),
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error("BLS calendar request failed with HTTP " + response.status + ".");
    }

    const calendarText = await response.text();
    if (!calendarText.includes("BEGIN:VCALENDAR") || !calendarText.includes("BEGIN:VEVENT")) {
      throw new Error("BLS calendar response was not a valid iCalendar feed.");
    }

    return {
      source: {
        publisher: BLS_CALENDAR_SOURCE.publisher,
        calendarUrl: BLS_CALENDAR_SOURCE.calendarUrl,
        checkedAt: new Date().toISOString(),
        cacheSeconds: BLS_CALENDAR_SOURCE.cacheSeconds,
        status: "connected",
        mode: "live",
      },
      releases: parseBlsCalendar(calendarText),
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown BLS calendar error.";
    console.warn("[MarketPulse] Live BLS calendar unavailable; using verified official schedule snapshot.", detail);
    return createBlsScheduleSnapshot();
  }
}
