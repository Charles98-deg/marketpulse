export const FEDERAL_RESERVE_SOURCE = {
  id: "federal-reserve-monetary-policy-rss",
  publisher: "Board of Governors of the Federal Reserve System",
  feedUrl: "https://www.federalreserve.gov/feeds/press_monetary.xml",
  directoryUrl: "https://www.federalreserve.gov/feeds/feeds.htm",
  cacheSeconds: 900,
} as const;

export type FederalReserveAnnouncement = {
  id: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: string;
  receivedAt: string;
  publisher: string;
  sourceUrl: string;
  verification: "confirmed";
  verificationReason: string;
  affectedInstruments: string[];
};

export type FederalReserveFeed = {
  source: {
    id: string;
    publisher: string;
    feedUrl: string;
    checkedAt: string;
    cacheSeconds: number;
    status: "connected";
  };
  announcements: FederalReserveAnnouncement[];
};

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .trim();
}

function extractTag(xml: string, tag: string): string | null {
  const expression = new RegExp("<" + tag + "(?:\\\\s[^>]*)?>([\\\\s\\\\S]*?)</" + tag + ">", "i");
  const match = expression.exec(xml);
  return match ? decodeXml(match[1]) : null;
}

function isFederalReserveUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      (url.hostname === "federalreserve.gov" || url.hostname.endsWith(".federalreserve.gov"));
  } catch {
    return false;
  }
}

export function parseFederalReserveFeed(
  xml: string,
  receivedAt = new Date(),
): FederalReserveAnnouncement[] {
  if (!xml.includes("<rss") || !xml.includes("<channel")) {
    throw new Error("Federal Reserve response is not a valid RSS document.");
  }

  const items = xml.match(/<item(?:\\\\s[^>]*)?>[\\\\s\\\\S]*?<\\\\/item>/gi) ?? [];
  const seen = new Set<string>();
  const announcements: FederalReserveAnnouncement[] = [];

  for (const item of items) {
    const title = extractTag(item, "title");
    const summary = extractTag(item, "description") ?? "";
    const sourceUrl = extractTag(item, "link");
    const guid = extractTag(item, "guid") ?? sourceUrl;
    const publishedText = extractTag(item, "pubDate");
    const category = extractTag(item, "category") ?? "Monetary Policy";
    const publishedAt = publishedText ? new Date(publishedText) : null;

    if (
      !title ||
      !sourceUrl ||
      !guid ||
      !isFederalReserveUrl(sourceUrl) ||
      !publishedAt ||
      !Number.isFinite(publishedAt.getTime()) ||
      seen.has(guid)
    ) continue;

    seen.add(guid);
    announcements.push({
      id: guid,
      title,
      summary,
      category,
      publishedAt: publishedAt.toISOString(),
      receivedAt: receivedAt.toISOString(),
      publisher: FEDERAL_RESERVE_SOURCE.publisher,
      sourceUrl,
      verification: "confirmed",
      verificationReason: "This item appears in the Federal Reserve's official monetary-policy RSS feed.",
      affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
    });
  }

  return announcements
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 20);
}

export async function fetchFederalReserveFeed(): Promise<FederalReserveFeed> {
  const response = await fetch(FEDERAL_RESERVE_SOURCE.feedUrl, {
    headers: { Accept: "application/rss+xml, application/xml, text/xml;q=0.9" },
    signal: AbortSignal.timeout(12_000),
    cache: "force-cache",
    next: { revalidate: FEDERAL_RESERVE_SOURCE.cacheSeconds },
  });

  if (!response.ok) {
    throw new Error("Federal Reserve RSS request failed with HTTP " + response.status + ".");
  }

  const xml = await response.text();
  if (xml.length > 2_000_000) {
    throw new Error("Federal Reserve RSS response exceeded the permitted size.");
  }

  return {
    source: {
      id: FEDERAL_RESERVE_SOURCE.id,
      publisher: FEDERAL_RESERVE_SOURCE.publisher,
      feedUrl: FEDERAL_RESERVE_SOURCE.feedUrl,
      checkedAt: new Date().toISOString(),
      cacheSeconds: FEDERAL_RESERVE_SOURCE.cacheSeconds,
      status: "connected",
    },
    announcements: parseFederalReserveFeed(xml),
  };
}
