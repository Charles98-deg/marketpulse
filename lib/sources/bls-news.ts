import { blsProxyHeaders, blsProxyUrl } from "@/lib/sources/bls-proxy";
export const BLS_NEWS_FEEDS = [
  {
    id: "bls-cpi-atom",
    key: "cpi",
    publisher: "U.S. Bureau of Labor Statistics — Consumer Price Index",
    url: "https://www.bls.gov/feed/cpi.rss",
    affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
  },
  {
    id: "bls-employment-atom",
    key: "employment",
    publisher: "U.S. Bureau of Labor Statistics — Employment Situation",
    url: "https://www.bls.gov/feed/empsit.rss",
    affectedInstruments: ["NAS100", "US30", "US500", "XAUUSD"],
  },
] as const;

export type BlsNewsAnnouncement = {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  sourceUrl: string;
  publisher: string;
  sourceId: string;
  sourceRecordId: string;
  affectedInstruments: string[];
};

export type BlsNewsSourceStatus = {
  id: string;
  publisher: string;
  status: "available" | "unavailable";
  checkedAt: string | null;
  message?: string;
};

export type BlsNewsFeedResult = {
  sources: BlsNewsSourceStatus[];
  announcements: BlsNewsAnnouncement[];
};

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const expression = new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i");
  return decodeXml(expression.exec(xml)?.[1] ?? "");
}

function safeBlsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !(url.hostname === "bls.gov" || url.hostname.endsWith(".bls.gov"))
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function parseBlsAtomFeed(
  xml: string,
  feed: (typeof BLS_NEWS_FEEDS)[number],
): BlsNewsAnnouncement[] {
  if (xml.length > 2_000_000 || !/<feed(?:\s|>)/i.test(xml)) {
    throw new Error("BLS response is not a valid Atom feed.");
  }

  const entries = xml.match(/<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi) ?? [];
  const announcements = entries.flatMap((entry): BlsNewsAnnouncement[] => {
    const title = extractTag(entry, "title");
    const id = extractTag(entry, "id");
    const summary = extractTag(entry, "content") || extractTag(entry, "summary");
    const publishedAt = extractTag(entry, "published") || extractTag(entry, "updated");
    const linkMatch = /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i.exec(entry);
    const sourceUrl = linkMatch ? safeBlsUrl(decodeXml(linkMatch[1])) : null;
    const publishedDate = new Date(publishedAt);

    if (
      !title ||
      !id ||
      !summary ||
      !sourceUrl ||
      !publishedAt ||
      !Number.isFinite(publishedDate.getTime())
    ) return [];

    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 180);
    return [{
      id: "bls-" + feed.key + "-" + safeId,
      title,
      summary,
      publishedAt: publishedDate.toISOString(),
      sourceUrl,
      publisher: feed.publisher,
      sourceId: feed.id,
      sourceRecordId: id,
      affectedInstruments: [...feed.affectedInstruments],
    }];
  });

  const unique = new Map<string, BlsNewsAnnouncement>();
  for (const item of announcements) {
    if (!unique.has(item.sourceRecordId)) unique.set(item.sourceRecordId, item);
  }

  return [...unique.values()].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
}

async function fetchOneFeed(
  feed: (typeof BLS_NEWS_FEEDS)[number],
): Promise<{ source: BlsNewsSourceStatus; announcements: BlsNewsAnnouncement[] }> {
  const proxyUrl = blsProxyUrl(feed.key);
  const response = await fetch(proxyUrl ?? feed.url, {
    headers: {
      Accept: "application/atom+xml, application/xml;q=0.9, */*;q=0.8",
      ...(proxyUrl ? blsProxyHeaders() : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error("BLS RSS request failed with HTTP " + response.status + ".");
  }

  const xml = await response.text();
  const checkedAt = new Date().toISOString();
  const announcements = parseBlsAtomFeed(xml, feed);
  if (announcements.length === 0) throw new Error("No BLS release entries could be parsed.");

  return {
    source: {
      id: feed.id,
      publisher: feed.publisher,
      status: "available",
      checkedAt,
    },
    announcements,
  };
}

export async function fetchBlsNewsFeeds(): Promise<BlsNewsFeedResult> {
  const results = await Promise.allSettled(BLS_NEWS_FEEDS.map(fetchOneFeed));
  const sources: BlsNewsSourceStatus[] = [];
  const announcements: BlsNewsAnnouncement[] = [];

  results.forEach((result, index) => {
    const feed = BLS_NEWS_FEEDS[index];
    if (result.status === "fulfilled") {
      sources.push(result.value.source);
      announcements.push(...result.value.announcements);
    } else {
      sources.push({
        id: feed.id,
        publisher: feed.publisher,
        status: "unavailable",
        checkedAt: null,
        message: "The official BLS news release feed could not be retrieved.",
      });
    }
  });

  const unique = new Map<string, BlsNewsAnnouncement>();
  for (const announcement of announcements) {
    if (!unique.has(announcement.sourceRecordId)) {
      unique.set(announcement.sourceRecordId, announcement);
    }
  }

  return {
    sources,
    announcements: [...unique.values()].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt),
    ),
  };
}
