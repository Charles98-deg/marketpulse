export const BEA_PCE_NEWS_SOURCE = {
  id: "bea-personal-income-rss",
  publisher: "U.S. Bureau of Economic Analysis — Personal Income and Outlays",
  feedUrl: "https://apps.bea.gov/rss/rss.xml",
  sourceUrl: "https://www.bea.gov/data/personal-consumption-expenditures-price-index",
  cacheSeconds: 900,
} as const;

export type BeaPceNewsAnnouncement = {
  id: string;
  sourceId: string;
  sourceRecordId: string;
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string;
  sourceUrl: string;
  period: string;
  personalIncomePercentChange: string | null;
  previousPeriod: string | null;
  previousIncomePercentChange: string | null;
  pceSpendingPercentChange: string | null;
  pceSpendingAmountBillions: string | null;
  nextReleaseDate: string | null;
  unitsOfMeasure: string | null;
  changeUnit: string | null;
  affectedInstruments: string[];
};

export type BeaPceNewsResult = {
  source: {
    id: string;
    publisher: string;
    status: "available" | "unavailable";
    checkedAt: string | null;
    message?: string;
  };
  announcements: BeaPceNewsAnnouncement[];
};

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&ndash;|&#8211;/g, "–")
    .replace(/&mdash;|&#8212;/g, "—")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const expression = new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i");
  return decodeXml(expression.exec(xml)?.[1] ?? "");
}

function stripMarkup(value: string): string {
  return decodeXml(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function safeBeaUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !(url.hostname === "bea.gov" || url.hostname.endsWith(".bea.gov"))
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function extractSupplemental(item: string, name: string, field: string): string | null {
  const expression = /<supplemental\b([^>]*)>([\s\S]*?)<\/supplemental>/gi;
  for (const match of item.matchAll(expression)) {
    const nameMatch = /\bname=["']([^"']+)["']/i.exec(match[1]);
    if (nameMatch?.[1] !== name) continue;
    const value = extractTag(match[2], field);
    return value || null;
  }
  return null;
}

export function parseBeaPceNewsFeed(xml: string): BeaPceNewsAnnouncement[] {
  if (xml.length > 3_000_000 || !/<rss(?:\s|>)/i.test(xml)) {
    throw new Error("BEA response is not a valid RSS feed.");
  }

  const items = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) ?? [];
  const announcements = items.flatMap((item): BeaPceNewsAnnouncement[] => {
    const itemName = /\bname=["']([^"']+)["']/i.exec(/^<item\b([^>]*)>/i.exec(item)?.[1] ?? "")?.[1];
    if (itemName !== "Personal Income and Outlays") return [];

    const title = extractTag(item, "title");
    const sourceRecordId = extractTag(item, "guid") || extractTag(item, "link");
    const sourceUrl = safeBeaUrl(extractTag(item, "link"));
    const summary = stripMarkup(extractTag(item, "description"));
    const publishedText = extractTag(item, "pubDate");
    const publishedDate = new Date(publishedText);
    if (
      !title ||
      !sourceRecordId ||
      !sourceUrl ||
      !summary ||
      !publishedText ||
      !Number.isFinite(publishedDate.getTime())
    ) return [];

    const period = extractTag(item, "infoDate");
    const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(item)?.[1] ?? "";
    const current = /<current\b[^>]*>([\s\S]*?)<\/current>/i.exec(main)?.[1] ?? "";
    const previous = /<previous\b[^>]*>([\s\S]*?)<\/previous>/i.exec(main)?.[1] ?? "";
    const infoDate = extractTag(current, "infoDate");
    const previousInfoDate = extractTag(previous, "infoDate");
    const incomeChange = extractTag(current, "percentChange");
    const previousIncomeChange = extractTag(previous, "percentChange");
    const nextReleaseDate = extractTag(item, "NextReleaseDate") || null;

    const safeId = sourceRecordId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 180);

    return [{
      id: "bea-pio-" + safeId,
      sourceId: BEA_PCE_NEWS_SOURCE.id,
      sourceRecordId,
      title,
      summary,
      publisher: BEA_PCE_NEWS_SOURCE.publisher,
      publishedAt: publishedDate.toISOString(),
      sourceUrl,
      period: infoDate || period || "Period not supplied",
      personalIncomePercentChange: incomeChange || null,
      previousPeriod: previousInfoDate || null,
      previousIncomePercentChange: previousIncomeChange || null,
      pceSpendingPercentChange: extractSupplemental(item, "Personal Consumption Expenditures", "percentChange"),
      pceSpendingAmountBillions: extractSupplemental(item, "Personal Consumption Expenditures", "rateChange"),
      nextReleaseDate,
      unitsOfMeasure: extractTag(item, "unitsOfMeasure") || null,
      changeUnit: extractTag(item, "changeUnit") || null,
      affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    }];
  });

  const unique = new Map<string, BeaPceNewsAnnouncement>();
  for (const announcement of announcements) {
    if (!unique.has(announcement.sourceRecordId)) {
      unique.set(announcement.sourceRecordId, announcement);
    }
  }

  return [...unique.values()].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
}

export async function fetchBeaPceNewsFeed(): Promise<BeaPceNewsResult> {
  const response = await fetch(BEA_PCE_NEWS_SOURCE.feedUrl, {
    headers: { Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8" },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error("BEA RSS request failed with HTTP " + response.status + ".");
  }

  const xml = await response.text();
  const announcements = parseBeaPceNewsFeed(xml);
  if (announcements.length === 0) throw new Error("No BEA Personal Income and Outlays entries could be parsed.");

  return {
    source: {
      id: BEA_PCE_NEWS_SOURCE.id,
      publisher: BEA_PCE_NEWS_SOURCE.publisher,
      status: "available",
      checkedAt: new Date().toISOString(),
    },
    announcements,
  };
}
